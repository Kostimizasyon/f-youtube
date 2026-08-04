console.log("Worker running!!!")

chrome.runtime.onMessage.addListener((message) => {
    if (message.title === "toggle") 
        handleToggleMessage()
})

handleToggleMessage()

function handleToggleMessage() {
    chrome.storage.local.get("extensionEnabled").then((data) => {
        const isOn = data.extensionEnabled ?? true
        toggleFunctionality(isOn)
    })
}


function toggleFunctionality(isOn) {

    if (isOn) 
        chrome.tabs.onUpdated.addListener(replaceHomepage)
    else 
        chrome.tabs.onUpdated.removeListener(replaceHomepage)
}

async function replaceHomepage(_tabId, changeInfo, tab) {
    console.log("Running!!!!")
    if (checkYTHomePage(tab, changeInfo)) {
        console.log("Found a homepage!")
        const vids = await scrapeHistory()
        chrome.tabs.sendMessage(tab.id, { type: 'REPLACE_HOMEPAGE', vids })
    }
}

// check whether the current page is the youtube homepage or not
function checkYTHomePage(tab, changeInfo) {

	if (tab && tab.url && tab.url == "https://www.youtube.com/" && changeInfo.status === "complete") {
		return true
	}

	return false
}

async function scrapeHistory() {
	const data = await chrome.history.search({
		text: "youtube.com/watch",
		maxResults: 50,
		startTime: 0,
	})

	if (data.length === 0) {
		console.log("No YT history found.")
		return []
	}

	const shuffled = [...data].sort(() => 0.5 - Math.random())
	const selected = shuffled.slice(0, 20)
	return await scrapeRecommendedFromSelected(selected)
}

async function scrapeRecommendedFromSelected(selectedHistory) {

	const newWindow = await chrome.windows.create({
		focused: false,
		incognito: true,
	})


    if (!newWindow || !newWindow.id) {
        throw new Error("Failed to create incognito window — check that 'Allow in Incognito' is enabled for this extension.")
    }

	const windowId = newWindow.id

	const allResults = await Promise.all(
		selectedHistory.map(video => scrapeRecommendedFromLink(video.url, windowId))
	)

    chrome.windows.remove(windowId)

    return allResults.flat().slice(0, 20); //TODO: also input
}

async function scrapeRecommendedFromLink(link, windowId) {
	
	const tab = await chrome.tabs.create({ url: link, active: false, windowId: windowId })
	const tabId = tab.id

	// wait till all pages load
	await new Promise((resolve) => {
		const listener = (updatedTabId, info) => {
			if (updatedTabId === tabId && info.status === 'complete') {
				chrome.tabs.onUpdated.removeListener(listener)
				resolve()
			}
		}
		chrome.tabs.onUpdated.addListener(listener)
	})

	await new Promise(resolve => setTimeout(resolve, 1000))

	const results = await scrapeReccommendedFromTab(tabId)

	return results
	
}

async function scrapeReccommendedFromTab(tabId) {
   try {
        const results = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: async () => {
                const waitForSelector = (selector, timeout = 5000) => {
                    return new Promise((resolve) => {
                        const start = Date.now();
                        const interval = setInterval(() => {
                            const el = document.querySelector(selector);
                            if (el || (Date.now() - start) > timeout) {
                                clearInterval(interval);
                                resolve(el);
                            }
                        }, 100);
                    });
                };

                // 1. Wait for the new lockup view model to render
                await waitForSelector('yt-lockup-view-model', 2000);

                // 2. Select all recommendation instances
                const videoNodes = document.querySelectorAll('yt-lockup-view-model');
                const data = [];

                videoNodes.forEach((node) => {
                    const titleEl = node.querySelector('.ytLockupMetadataViewModelTitle');
                    const rawTitle = titleEl?.getAttribute('aria-label') || titleEl?.innerText || "";
                    const title = rawTitle.split('\n')[0].trim();
                    const url = titleEl?.href;

                    // Thumbnail img is lazy-loaded and never fires in an unfocused window,
                    // so build it directly from the video ID instead.
                    const videoIdMatch = url?.match(/[?&]v=([^&]+)/);
                    const videoId = videoIdMatch ? videoIdMatch[1] : null;
                    const thumbnail = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "";

                    // Duration lives in the thumbnail's bottom overlay badge, not the title text
                    const overlayEl = node.querySelector('yt-thumbnail-view-model .ytThumbnailBottomOverlayViewModelHost');
                    const videoLength = overlayEl?.querySelector('.badge-shape-wiz__text')?.innerText?.trim()
                        || overlayEl?.innerText?.trim()
                        || "0:00";

                    const channelNameEl = node.querySelector('.ytLockupMetadataViewModelMetadata');
                    const channelName = channelNameEl?.innerText?.trim() || "Unknown Channel";

                    console.log({ title, videoLength, url, thumbnail, channelName });

                    if (title && url) {
                        data.push({ title, videoLength, url, thumbnail, channelName });
                    }
                });
                              
                return data;
            }
        });

        return results[0].result;
    } catch (err) {
        console.error("Scraper Error:", err);
        return [];
    }
}
