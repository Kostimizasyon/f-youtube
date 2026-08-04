console.log("Hello world!")

var isOn = true

const toggleButton = document.querySelector("#toggle-button");

// Change the UI according to whether the app is on or off
document.addEventListener('DOMContentLoaded', async () => {
	await initData()
	loadUI()
})

async function initData() {
	const data = await chrome.storage.local.get("extensionEnabled")
	console.log(data)
	isOn = data.extensionEnabled ?? true
}

function loadUI() {
	console.log("loading UI")

	if (isOn) {
		toggleButton.className = "toggle-button-on"
		toggleButton.textContent = "Working!"
		
	}
	else {
		toggleButton.className = "toggle-button-off"
		toggleButton.textContent = "Sleeping"
	}
	sendMessage()
}

function sendMessage() {
 	chrome.runtime.sendMessage({ title:"toggle" }) 
}

async function toggleApp() {
	console.log("loading app")
	isOn = !isOn
	await chrome.storage.local.set({ extensionEnabled : isOn })
	const data = await chrome.storage.local.get("extensionEnabled")
	console.log(data)
	loadUI()
}

toggleButton.addEventListener('click', toggleApp)
