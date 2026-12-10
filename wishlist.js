const STORAGE_KEY = "christmasWishlist";
const CURRENT_USER_KEY = "christmasCurrentUser";

let wishlistData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    users: {},
    selectedUser: null
};

let currentUser = localStorage.getItem(CURRENT_USER_KEY);

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistData));
}

function saveCurrentUser() {
    if (currentUser) {
        localStorage.setItem(CURRENT_USER_KEY, currentUser);
    } else {
        localStorage.removeItem(CURRENT_USER_KEY);
    }
}

function cleanName(name) {
    return name.trim();
}

function isLoggedIn() {
    return currentUser && wishlistData.users[currentUser];
}

/* -------------------------
   LOGIN AND REGISTRATION
-------------------------- */

const authForm = document.querySelector("#authForm");

if (authForm) {
    authForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const name = cleanName(document.querySelector("#authName").value);
        const pin = document.querySelector("#authPin").value;
        const action = event.submitter.dataset.action;
        const message = document.querySelector("#authMessage");

        if (!name || !pin) {
            message.textContent = "Please enter a name and PIN.";
            return;
        }

        if (action === "register") {
            if (wishlistData.users[name]) {
                message.textContent = "That user already exists.";
                return;
            }

            wishlistData.users[name] = {
                pin: pin,
                gifts: []
            };

            currentUser = name;
            wishlistData.selectedUser = name;

            saveData();
            saveCurrentUser();

            message.textContent = `Account created for ${name}.`;
        }

        if (action === "login") {
            const user = wishlistData.users[name];

            if (!user || user.pin !== pin) {
                message.textContent = "Incorrect name or PIN.";
                return;
            }

            currentUser = name;
            wishlistData.selectedUser = name;

            saveData();
            saveCurrentUser();

            message.textContent = `Logged in as ${name}.`;
        }

        updateLoginDisplay();
    });
}

const logoutButton = document.querySelector("#logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function () {
        currentUser = null;
        wishlistData.selectedUser = null;

        saveCurrentUser();
        saveData();

        updateLoginDisplay();

        window.location.href = "homepage.html";
    });
}

function updateLoginDisplay() {
    const loggedInMessage = document.querySelector("#loggedInMessage");
    const logoutButton = document.querySelector("#logoutButton");

    if (!loggedInMessage) {
        return;
    }

    if (isLoggedIn()) {
        loggedInMessage.textContent = `Logged in as ${currentUser}.`;
        logoutButton.style.display = "inline-block";
    } else {
        loggedInMessage.textContent = "You are not logged in.";
        logoutButton.style.display = "none";
    }
}

updateLoginDisplay();

/* -------------------------
   CREATE WISHLIST ITEMS
-------------------------- */

const giftForm = document.querySelector("#giftForm");

if (giftForm) {
    const rows = document.querySelector("#giftRows");
    const message = document.querySelector("#formMessage");

    document.querySelector("#currentUserMessage").textContent = isLoggedIn()
        ? `You are adding gifts to ${currentUser}'s wishlist.`
        : "Please log in before adding gifts.";

    document.querySelector("#addRowButton").addEventListener("click", function () {
        const row = rows.firstElementChild.cloneNode(true);
        row.querySelectorAll("input").forEach(input => input.value = "");
        rows.appendChild(row);
        row.querySelector("input").focus();
    });

    giftForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!isLoggedIn()) {
            message.textContent = "You must be logged in first.";
            return;
        }

        const entries = [...rows.children].map(row => ({
            name: row.querySelector(".giftName").value.trim(),
            link: row.querySelector(".giftLink").value.trim()
        })).filter(gift => gift.name || gift.link);

        if (entries.length === 0 || entries.some(gift => !gift.name)) {
            message.textContent = "Please give each gift a name.";
            return;
        }

        entries.forEach((gift, i) => {
            wishlistData.users[currentUser].gifts.push({
                id: Date.now() + i, ...gift, purchased: false
            });
        });
        saveData();

        giftForm.reset();
        while (rows.children.length > 1) rows.lastElementChild.remove();
        message.textContent = `Gifts added: ${entries.length}`;
    });
}

/* -------------------------
   DISPLAY WISHLISTS
-------------------------- */

const peopleList = document.querySelector("#peopleList");
const wishlistItems = document.querySelector("#wishlistItems");
const selectedPersonHeading =
    document.querySelector("#selectedPersonHeading");

function displayPeople() {
    if (!peopleList) {
        return;
    }

    peopleList.innerHTML = "";

    const users = Object.keys(wishlistData.users);

    users.forEach(function (userName) {
        const button = document.createElement("button");

        button.textContent =
            `${userName} (${wishlistData.users[userName].gifts.length} gifts)`;

        button.addEventListener("click", function () {
            wishlistData.selectedUser = userName;
            saveData();
            displayWishlist();
        });

        peopleList.appendChild(button);
    });
}

function displayWishlist() {
    if (!wishlistItems) {
        return;
    }

    wishlistItems.innerHTML = "";

    const selectedUser = wishlistData.selectedUser;

    if (!selectedUser || !wishlistData.users[selectedUser]) {
        selectedPersonHeading.textContent = "Select a person";
        wishlistItems.innerHTML =
            "<p>Select a person to see their wishlist.</p>";
        return;
    }

    selectedPersonHeading.textContent = `${selectedUser}'s Wishlist`;

    const gifts = wishlistData.users[selectedUser].gifts;
    const canEdit = currentUser === selectedUser;

    if (gifts.length === 0) {
        wishlistItems.innerHTML = "<p>This wishlist is empty.</p>";
        return;
    }

    gifts.forEach(function (gift, index) {
        const giftElement = document.createElement("div");
        giftElement.className = "gift-item";

        giftElement.innerHTML = `
            <h3>${escapeHTML(gift.name)}</h3>

            ${
                gift.link
                    ? `<a href="${escapeHTML(gift.link)}" target="_blank">
                        View gift link
                       </a>`
                    : ""
            }

            <p>Status: ${gift.purchased ? "Purchased" : "Not purchased"}</p>

            ${
                canEdit
                    ? `
                    <button data-action="purchase" data-index="${index}">
                        ${gift.purchased ? "Mark Not Purchased" : "Mark Purchased"}
                    </button>

                    <button data-action="edit" data-index="${index}">
                        Edit
                    </button>

                    <button data-action="up" data-index="${index}">
                        Move Up
                    </button>

                    <button data-action="down" data-index="${index}">
                        Move Down
                    </button>

                    <button data-action="delete" data-index="${index}">
                        Remove
                    </button>
                    `
                    : "<p>Only the owner can edit this wishlist.</p>"
            }
        `;

        wishlistItems.appendChild(giftElement);
    });
}

/* -------------------------
   EDIT ONLY YOUR OWN LIST
-------------------------- */

if (wishlistItems) {
    wishlistItems.addEventListener("click", function (event) {
        const button = event.target.closest("button");

        if (!button) {
            return;
        }

        const selectedUser = wishlistData.selectedUser;

        if (currentUser !== selectedUser) {
            alert("You can only edit your own wishlist.");
            return;
        }

        const gifts = wishlistData.users[currentUser].gifts;
        const index = Number(button.dataset.index);
        const action = button.dataset.action;

        if (action === "purchase") {
            gifts[index].purchased = !gifts[index].purchased;
        }

        if (action === "delete") {
            gifts.splice(index, 1);
        }

        if (action === "up" && index > 0) {
            [gifts[index - 1], gifts[index]] =
                [gifts[index], gifts[index - 1]];
        }

        if (action === "down" && index < gifts.length - 1) {
            [gifts[index + 1], gifts[index]] =
                [gifts[index], gifts[index + 1]];
        }

        if (action === "edit") {
            const newName = prompt(
                "Enter the new gift name:",
                gifts[index].name
            );

            if (newName && newName.trim()) {
                const newLink = prompt(
                    "Enter the new gift link:",
                    gifts[index].link
                );

                gifts[index].name = newName.trim();
                gifts[index].link = newLink.trim();
            }
        }

        saveData();
        displayPeople();
        displayWishlist();
    });
}

if (peopleList) {
    displayPeople();
    displayWishlist();
}

/* -------------------------
   ADD A PERSON
-------------------------- */

const addPersonButton = document.querySelector("#addPersonButton");

if (addPersonButton) {
    addPersonButton.addEventListener("click", function () {
        const personName = prompt("Enter the person's name:");

        if (!personName || !personName.trim()) {
            return;
        }

        const cleanPersonName = personName.trim();

        if (wishlistData.users[cleanPersonName]) {
            alert("That person already exists.");
            return;
        }

        const personPin = prompt(
            `Create a PIN for ${cleanPersonName}:`
        );

        if (!personPin || !personPin.trim()) {
            alert("A PIN is required.");
            return;
        }

        wishlistData.users[cleanPersonName] = {
            pin: personPin.trim(),
            gifts: []
        };

        wishlistData.selectedUser = cleanPersonName;

        saveData();
        displayPeople();
        displayWishlist();

        alert(`${cleanPersonName} was added successfully.`);
    });
}

/* -------------------------
   PREVENT UNSAFE HTML
-------------------------- */

function escapeHTML(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

/* Keep every open page up to date */
function refreshData() {
    wishlistData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || wishlistData;
    currentUser = localStorage.getItem(CURRENT_USER_KEY);
    updateLoginDisplay();
    displayPeople();
    displayWishlist();
}

window.addEventListener("pageshow", refreshData);
window.addEventListener("storage", refreshData);