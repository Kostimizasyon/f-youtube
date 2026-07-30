console.log("Hello world!")


var isOn = true

const toggleButton = document.querySelector("#toggle-button");

// Change the UI according to whether the app is on or off
document.addEventListener('DOMContentLoaded', async () => {
	await loadUI()
})

async function loadUI() {
	console.log("loading UI")
	const data = await chrome.storage.local.get("extensionEnabled")
	isOn = data.extensionEnabled ?? true

	if (isOn) {
		toggleButton.className = "toggle-button-on"
		toggleButton.textContent = "Working!"
		
	}
	else {
		toggleButton.className = "toggle-button-off"
		toggleButton.textContent = "Sleeping"
	}
}

function sendMessage() {
 	chrome.runtime.sendMessage({ title:"toggle")   		
}

async function toggleApp() {

	console.log("loading app")
	isOn = !isOn

	chrome.storage.local.set({ extensionEnabled: isOn }).then( () => {

		if (isOn) {
			chrome.tabs.onUpdated.addListener(handleURL)
		}
		
		else {
			chrome.tabs.onUpdated.removeListener(handleURL)
		}
		loadUI()
		sendMessage()
	})
}

toggleButton.addEventListener('click', toggleApp)
