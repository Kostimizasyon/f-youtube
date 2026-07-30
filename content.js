showLoadingScreen();

chrome.storage.local.get("extensionEnabled").then((result) => {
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

function injectSpinnerKeyframes() {
    if (document.getElementById('vid-spinner-keyframes')) return
    const style = document.createElement('style')
    style.id = 'vid-spinner-keyframes'
    style.textContent = `@keyframes vid-spin { to { transform: rotate(360deg); } }`
    document.head.appendChild(style)
}
 
function showLoadingScreen() {
    console.log("Showing loading screen")
    const homePage = document.querySelector("#primary")
    if (!homePage) return
 
    injectSpinnerKeyframes()
 
    const wrapper = document.createElement('div')
    wrapper.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        padding: 80px 0;
    `
 
    const spinner = document.createElement('div')
    spinner.className = "spinner"
    spinner.style.cssText = `
        width: 40px;
        height: 40px;
        border: 4px solid #e0e0e0;
        border-top-color: #ff0000;
        border-radius: 50%;
        animation: vid-spin 0.8s linear infinite;
    `
 
    wrapper.appendChild(spinner)
    homePage.replaceChildren(wrapper)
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
    if (!homePage) return
 
    const grid = document.createElement('div')
    grid.style.cssText = `
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 24px 16px;
        padding: 16px;
    `
 
    const cards = convertToHTML(vids)
    cards.forEach(card => grid.appendChild(card))
 
    homePage.replaceChildren(grid)
}

function createVidCard(vid) {
    const link = document.createElement('a')
    link.href = vid.url
    link.style.cssText = `
        display: block;
        text-decoration: none;
        color: inherit;
        width: 100%;
        max-width: 360px;
        cursor: pointer;
    `
 
    const thumbContainer = document.createElement('div')
    thumbContainer.style.cssText = `
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        border-radius: 12px;
        overflow: hidden;
        background: #000;
        margin-bottom: 12px;
    `
 
    const thumbWrap = document.createElement('div')
    thumbWrap.style.cssText = `width: 100%; height: 100%;`
 
    const img = document.createElement('img')
    img.src = vid.thumbnail
    img.alt = vid.title
    img.loading = 'lazy'
    img.style.cssText = `
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.2s ease;
    `
 
    const duration = document.createElement('span')
    duration.textContent = vid.videoLength
    duration.style.cssText = `
        position: absolute;
        bottom: 6px;
        right: 6px;
        background: rgba(0, 0, 0, 0.8);
        color: #fff;
        font-size: 12px;
        font-weight: 500;
        padding: 2px 4px;
        border-radius: 4px;
        line-height: 1.2;
    `
 
    thumbWrap.appendChild(img)
    thumbContainer.appendChild(thumbWrap)
    thumbContainer.appendChild(duration)
 
    const title = document.createElement('span')
    title.textContent = vid.title
    title.style.cssText = `
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        font-size: 14px;
        font-weight: 500;
        line-height: 1.4;
        color: #238e96;
        margin-bottom: 6px;
    `
 
    const channelInfo = document.createElement('div')
    channelInfo.style.cssText = `display: flex; align-items: center; gap: 8px;`
 
    const channelIcon = document.createElement('div')
    channelIcon.style.cssText = `
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #d9d9d9;
        flex-shrink: 0;
    `
 
    const channelName = document.createElement('span')
    channelName.textContent = vid.channelName
    channelName.style.cssText = `font-size: 12px; color: #606060;`
 
    channelInfo.appendChild(channelIcon)
    channelInfo.appendChild(channelName)
 
    link.appendChild(thumbContainer)
    link.appendChild(title)
    link.appendChild(channelInfo)
 
    link.addEventListener('mouseenter', () => img.style.transform = 'scale(1.03)')
    link.addEventListener('mouseleave', () => img.style.transform = 'scale(1)')
 
    return link
}
 
function convertToHTML(vids) {
    const result = []
 
    if (vids.length === 0) {
        const warningEl = document.createElement('div')
        warningEl.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            padding: 60px 20px;
            text-align: center;
        `
        const warning = document.createElement('span')
        warning.textContent = "You dont got any youtube vids on your history, this extension works off of history"
        warning.style.cssText = `font-size: 14px; color: #606060;`
        warningEl.appendChild(warning)
        result.push(warningEl)
        return result
    }
 
    vids.forEach((vid) => {
        if (!vid) return
        const vidElement = document.createElement('div')
        vidElement.style.cssText = `width: 100%;`
        vidElement.appendChild(createVidCard(vid))
        result.push(vidElement)
    })
 
    console.log(result)
    return result
}