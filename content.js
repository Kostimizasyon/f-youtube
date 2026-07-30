chrome.storage.local.get(["extensionEnabled"]).then((result) => {
    if (result.extensionEnabled) {
        // Handles the very first load
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", showLoadingScreen);
        } else {
            showLoadingScreen(); // DOM already ready by the time script ran
        }

        // Handles YouTube's SPA navigation (no full page reload)
        document.addEventListener("yt-navigate-finish", () => {
            console.log("YouTube SPA navigation detected");
            showLoadingScreen();
        });
    }
});

function showLoadingScreen() {
    console.log("Showing loading screen")
    const homePage = document.querySelector("#primary")
    if (!homePage) return

    const loadingScreen = document.createElement('div')
    loadingScreen.className = "spinner"
    homePage.replaceChildren(loadingScreen)
}

chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
    console.log("Content script received:", message)

    if (message.type === 'REPLACE_HOMEPAGE') {
        replaceHomePage(message.vids)
    }
})

function replaceHomePage(vids) {
    console.log("Replacehomepage")

    const homePage = document.querySelector("#primary")

    const grid = document.createElement('div')
    grid.className = 'vid-grid'              // grid container

    const newVids = convertToHTML(vids)
    grid.append(...newVids)

    homePage.replaceChildren(grid)            // replace with the grid wrapper, not loose divs
}

function convertToHTML(vids) {
    const result = []

    if (vids.length === 0) {
        const vidElement = document.createElement('div')
        vidElement.className = 'warning-container'   // fixed: was `div.className`
        vidElement.innerHTML = `
            <span class="warning">
                You dont got any youtube vids on your history, this extension
                works off of history
            </span>
        `
        result.push(vidElement)
        return result
    }

vids.forEach((vid) => {
    const vidElement = document.createElement('div')
    vidElement.className = 'vid-card'
    vidElement.innerHTML = `
        <a href="${vid.url}" class="vid-link">
            <div class="thumbnail-container">
                <div class="vid-thumbnail">
                    <img src="${vid.thumbnail}" alt="${vid.title}" class="vid-thumbnail-img" loading="lazy">
                </div>
                <span class="vid-duration">${vid.videoLength}</span>
            </div>
            <span class="vid-title">${vid.title}</span>
            <div class="channel-info">
                <div class="channel-icon"></div>
                <span class="channel-name">${vid.channelName}</span>
            </div>
        </a>
    `
    result.push(vidElement)
})

    console.log(result)
    return result
}
