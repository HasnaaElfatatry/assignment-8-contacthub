var nameInput = document.getElementById("fullName");
var phoneInput = document.getElementById("phoneNumber");
var emailInput = document.getElementById("emailAddress");
var addressInput = document.getElementById("address");
var groupInput = document.getElementById("group");
var notesInput = document.getElementById("notes");
var favoriteInput = document.getElementById("isFavorite");
var emergencyInput = document.getElementById("isEmergency");
var photoInput = document.getElementById("photoInput");
var photoPreview = document.getElementById("photoPreview");
var searchInput = document.getElementById("searchInput");
var contactForm = document.getElementById("contactForm");
var saveContactBtn = document.getElementById("saveContactBtn");
var updateContactBtn = document.getElementById("updateContactBtn");
var modalElement = document.getElementById("addContactModal");
var contactModal = new bootstrap.Modal(modalElement);

var contactList = [];
var currentIndex = -1;
var selectedPhoto = "";
var photoReader = null;
var avatarColors = ["#6366f1", "#3b82f6", "#f97316", "#ec4899", "#10b981"];
var groupLabels = { family: "Family", friends: "Friends", work: "Work", school: "School", other: "Other" };

// Get saved contacts from LOCAL STORAGE
try {
  if (localStorage.getItem("contactHubContacts") !== null) {
    contactList = JSON.parse(localStorage.getItem("contactHubContacts"));
    if (Array.isArray(contactList) === false) {
      contactList = [];
    }
    // Skip broken entries, and keep optional fields as strings
    for (var i = contactList.length - 1; i >= 0; i--) {
      var contact = contactList[i];
      if (!contact || typeof contact.name !== "string" || typeof contact.phone !== "string") {
        contactList.splice(i, 1);
      } else {
        contact.email = String(contact.email || "");
        contact.address = String(contact.address || "");
        contact.group = String(contact.group || "");
        contact.notes = String(contact.notes || "");
        contact.photo = String(contact.photo || "");
      }
    }
  }
} catch (error) {
  showMessage("error", "Could not load contacts", "Saved contacts could not be read in this browser.");
}

displayData();

// Save and Update use the same form
contactForm.onsubmit = function (event) {
  event.preventDefault();
  if (currentIndex === -1) {
    addContact();
  } else {
    updateContact();
  }
};
document.getElementById("addContactBtn").onclick = resetToAllInputs;
searchInput.oninput = displayData;
photoInput.onchange = readContactPhoto;
modalElement.addEventListener("hidden.bs.modal", resetToAllInputs);
modalElement.addEventListener("shown.bs.modal", function () {
  nameInput.focus();
});

function addContact() {
  if (photoReader !== null || validateContactForm() === false) {
    return;
  }

  var contact = {
    name: nameInput.value.trim().replace(/\s+/g, " "),
    phone: normalizePhone(phoneInput.value),
    email: emailInput.value.trim(),
    address: addressInput.value.trim(),
    group: groupInput.value,
    notes: notesInput.value.trim(),
    isFavorite: favoriteInput.checked,
    isEmergency: emergencyInput.checked,
    photo: selectedPhoto,
  };

  // Add contact inside Array
  contactList.push(contact);
  if (saveContacts() === false) {
    contactList.pop();
    return;
  }
  displayData();
  contactModal.hide();
  showMessage("success", "Contact added", "Your new contact has been saved.");
}

function setFormToUpdate(index) {
  resetToAllInputs();
  currentIndex = index;
  var contact = contactList[index];
  nameInput.value = contact.name;
  phoneInput.value = contact.phone;
  emailInput.value = contact.email;
  addressInput.value = contact.address;
  groupInput.value = contact.group;
  notesInput.value = contact.notes;
  favoriteInput.checked = contact.isFavorite;
  emergencyInput.checked = contact.isEmergency;
  selectedPhoto = contact.photo;
  if (selectedPhoto !== "") {
    photoPreview.innerHTML = `<img src="${escapeHTML(selectedPhoto)}" alt="Contact photo" />`;
  }
  saveContactBtn.classList.add("d-none");
  updateContactBtn.classList.remove("d-none");
  document.getElementById("addContactModalLabel").textContent = "Edit Contact";
  contactModal.show();
}

function updateContact() {
  if (photoReader !== null || validateContactForm() === false) {
    return;
  }

  var oldContact = contactList[currentIndex];
  contactList[currentIndex] = {
    name: nameInput.value.trim().replace(/\s+/g, " "),
    phone: normalizePhone(phoneInput.value),
    email: emailInput.value.trim(),
    address: addressInput.value.trim(),
    group: groupInput.value,
    notes: notesInput.value.trim(),
    isFavorite: favoriteInput.checked,
    isEmergency: emergencyInput.checked,
    photo: selectedPhoto,
  };

  if (saveContacts() === false) {
    contactList[currentIndex] = oldContact;
    return;
  }
  displayData();
  contactModal.hide();
  showMessage("success", "Contact updated", "Your changes have been saved.");
}

function deleteContact(index) {
  Swal.fire({
    icon: "warning",
    title: "Delete contact?",
    text: 'Are you sure you want to delete "' + contactList[index].name + '"?',
    showCancelButton: true,
    confirmButtonText: "Delete",
    cancelButtonText: "Cancel",
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#718096",
    focusCancel: true,
  }).then(function (result) {
    if (result.isConfirmed === false) {
      return;
    }
    var deletedContact = contactList[index];
    contactList.splice(index, 1);
    if (saveContacts() === false) {
      contactList.splice(index, 0, deletedContact);
      return;
    }
    displayData();
    showMessage("success", "Contact deleted", "The contact has been deleted.");
  });
}

function toggleFavorite(index) {
  contactList[index].isFavorite = !contactList[index].isFavorite;
  if (saveContacts() === false) {
    contactList[index].isFavorite = !contactList[index].isFavorite;
    return;
  }
  displayData();
}

function toggleEmergency(index) {
  contactList[index].isEmergency = !contactList[index].isEmergency;
  if (saveContacts() === false) {
    contactList[index].isEmergency = !contactList[index].isEmergency;
    return;
  }
  displayData();
}

function resetToAllInputs() {
  contactForm.reset();
  currentIndex = -1;
  selectedPhoto = "";
  photoReader = null;
  photoPreview.innerHTML = '<i class="fas fa-user"></i>';
  saveContactBtn.disabled = false;
  updateContactBtn.disabled = false;
  saveContactBtn.classList.remove("d-none");
  updateContactBtn.classList.add("d-none");
  document.getElementById("addContactModalLabel").textContent = "Add New Contact";
  setFieldError(nameInput, "nameError", "");
  setFieldError(phoneInput, "phoneError", "");
  setFieldError(emailInput, "emailError", "");
  setFieldError(addressInput, "addressError", "");
  setFieldError(notesInput, "notesError", "");
  setFieldError(photoInput, "photoError", "");
}

function displayData() {
  var cartona = "";
  var favoritesCartona = "";
  var emergencyCartona = "";
  var favoritesCount = 0;
  var emergencyCount = 0;
  var search = searchInput.value.trim().toLowerCase();
  var phoneSearch = normalizePhone(search);

  // Use the original array index, even while searching
  for (var i = 0; i < contactList.length; i++) {
    var contact = contactList[i];
    var color = avatarColors[i % avatarColors.length];
    var words = contact.name.split(/\s+/);
    var initials = words[0].charAt(0);
    if (words.length > 1) {
      initials += words[words.length - 1].charAt(0);
    }
    var avatar = escapeHTML(initials.toUpperCase());
    if (contact.photo !== "") {
      avatar = `<img src="${escapeHTML(contact.photo)}" alt="${escapeHTML(contact.name)}" />`;
    }

    var favoriteClass = "";
    var favoriteIcon = "far";
    var emergencyClass = "";
    var emergencyIcon = "far";
    var avatarClass = "";
    var tags = "";
    var details = "";
    var notes = "";
    var emailAction = '<button type="button" class="contact-action email" title="No email address" aria-label="No email address" disabled><i class="fas fa-envelope" aria-hidden="true"></i></button>';

    if (contact.isFavorite) {
      favoriteClass = " active";
      favoriteIcon = "fas";
      avatarClass += " favorite";
      favoritesCount++;
      favoritesCartona += `
        <div class="sidebar-contact-card">
          <div class="sidebar-contact-avatar" style="background: ${color}">${avatar}</div>
          <div class="sidebar-contact-info"><h5>${escapeHTML(contact.name)}</h5><p>${escapeHTML(contact.phone)}</p></div>
          <a class="sidebar-call-btn favorites-call" href="tel:${escapeHTML(contact.phone)}" title="Call" aria-label="Call ${escapeHTML(contact.name)}"><i class="fas fa-phone" aria-hidden="true"></i></a>
        </div>`;
    }
    if (contact.isEmergency) {
      emergencyClass = " active";
      emergencyIcon = "fas";
      avatarClass += " emergency";
      tags = '<span class="tag emergency"><i class="fas fa-heartbeat" aria-hidden="true"></i> Emergency</span>';
      emergencyCount++;
      emergencyCartona += `
        <div class="sidebar-contact-card">
          <div class="sidebar-contact-avatar" style="background: ${color}">${avatar}</div>
          <div class="sidebar-contact-info"><h5>${escapeHTML(contact.name)}</h5><p>${escapeHTML(contact.phone)}</p></div>
          <a class="sidebar-call-btn emergency-call" href="tel:${escapeHTML(contact.phone)}" title="Call" aria-label="Call ${escapeHTML(contact.name)}"><i class="fas fa-phone" aria-hidden="true"></i></a>
        </div>`;
    }
    if (groupLabels[contact.group]) {
      tags = `<span class="tag ${escapeHTML(contact.group)}">${groupLabels[contact.group]}</span>` + tags;
    }
    if (contact.email !== "") {
      details += `<div class="contact-detail email"><i class="fas fa-envelope" aria-hidden="true"></i><span>${escapeHTML(contact.email)}</span></div>`;
      emailAction = `<a class="contact-action email" href="mailto:${escapeHTML(contact.email)}" title="Email" aria-label="Email ${escapeHTML(contact.name)}"><i class="fas fa-envelope" aria-hidden="true"></i></a>`;
    }
    if (contact.address !== "") {
      details += `<div class="contact-detail address"><i class="fas fa-map-marker-alt" aria-hidden="true"></i><span>${escapeHTML(contact.address)}</span></div>`;
    }
    if (contact.notes !== "") {
      notes = `<p class="small text-secondary text-break">${escapeHTML(contact.notes)}</p>`;
    }

    if (
      search === "" ||
      contact.name.toLowerCase().includes(search) ||
      contact.email.toLowerCase().includes(search) ||
      (phoneSearch !== "" && contact.phone.includes(phoneSearch))
    ) {
      cartona += `
        <div class="col-md-6">
          <div class="contact-card h-100">
            <div class="contact-header">
              <div class="contact-avatar${avatarClass}" style="background: ${color}">${avatar}</div>
              <div class="contact-info"><h4>${escapeHTML(contact.name)}</h4></div>
            </div>
            <div class="contact-details">
              <div class="contact-detail phone"><i class="fas fa-phone" aria-hidden="true"></i><span>${escapeHTML(contact.phone)}</span></div>
              ${details}
            </div>
            <div class="contact-tags">${tags}</div>
            ${notes}
            <div class="contact-actions">
              <a class="contact-action call" href="tel:${escapeHTML(contact.phone)}" title="Call" aria-label="Call ${escapeHTML(contact.name)}"><i class="fas fa-phone" aria-hidden="true"></i></a>
              ${emailAction}
              <button type="button" class="contact-action favorite${favoriteClass}" onclick="toggleFavorite(${i})" title="Favorite" aria-pressed="${contact.isFavorite}"><i class="${favoriteIcon} fa-star" aria-hidden="true"></i></button>
              <button type="button" class="contact-action emergency${emergencyClass}" onclick="toggleEmergency(${i})" title="Emergency" aria-pressed="${contact.isEmergency}"><i class="${emergencyIcon} fa-heart" aria-hidden="true"></i></button>
              <button type="button" class="contact-action" onclick="setFormToUpdate(${i})" title="Edit" aria-label="Edit ${escapeHTML(contact.name)}"><i class="fas fa-edit" aria-hidden="true"></i></button>
              <button type="button" class="contact-action delete" onclick="deleteContact(${i})" title="Delete" aria-label="Delete ${escapeHTML(contact.name)}"><i class="fas fa-trash" aria-hidden="true"></i></button>
            </div>
          </div>
        </div>`;
    }
  }

  if (cartona === "") {
    var message = "No contacts found. Try another name, phone number or email.";
    if (contactList.length === 0) {
      message = "No contacts yet. Click Add Contact to get started.";
    }
    cartona = `<div class="col-12"><p class="empty-state">${message}</p></div>`;
  }
  if (favoritesCartona === "") {
    favoritesCartona = '<p class="empty-state">No favorites yet. Star a contact for quick access.</p>';
  }
  if (emergencyCartona === "") {
    emergencyCartona = '<p class="empty-state">No emergency contacts yet.</p>';
  }

  document.getElementById("rowData").innerHTML = cartona;
  document.getElementById("favoritesList").innerHTML = favoritesCartona;
  document.getElementById("emergencyList").innerHTML = emergencyCartona;
  document.getElementById("totalContacts").textContent = contactList.length;
  document.getElementById("contactsCount").textContent = contactList.length;
  document.getElementById("favoritesCount").textContent = favoritesCount;
  document.getElementById("emergencyCount").textContent = emergencyCount;
}

function readContactPhoto() {
  // A new selection replaces any older pending read
  photoReader = null;
  saveContactBtn.disabled = false;
  updateContactBtn.disabled = false;
  setFieldError(photoInput, "photoError", "");
  var file = photoInput.files[0];
  if (!file) {
    return;
  }
  if (file.type.startsWith("image/") === false || file.size > 1024 * 1024) {
    setFieldError(photoInput, "photoError", "Please choose an image up to 1 MB.");
    return;
  }

  var reader = new FileReader();
  photoReader = reader;
  saveContactBtn.disabled = true;
  updateContactBtn.disabled = true;
  reader.onload = function () {
    if (photoReader !== reader) {
      return;
    }
    selectedPhoto = reader.result;
    photoPreview.innerHTML = `<img src="${escapeHTML(selectedPhoto)}" alt="Contact photo" />`;
    photoReader = null;
    saveContactBtn.disabled = false;
    updateContactBtn.disabled = false;
  };
  reader.onerror = function () {
    if (photoReader !== reader) {
      return;
    }
    photoReader = null;
    saveContactBtn.disabled = false;
    updateContactBtn.disabled = false;
    setFieldError(photoInput, "photoError", "This photo could not be read. Choose another photo.");
  };
  reader.readAsDataURL(file);
}

function validateContactForm() {
  setFieldError(nameInput, "nameError", "");
  setFieldError(phoneInput, "phoneError", "");
  setFieldError(emailInput, "emailError", "");
  setFieldError(addressInput, "addressError", "");
  setFieldError(notesInput, "notesError", "");

  var name = nameInput.value.trim();
  var phone = normalizePhone(phoneInput.value);
  var email = emailInput.value.trim();
  var emailRegex = /^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

  if (/^[\p{L}\p{M}][\p{L}\p{M} .\u2019'-]{1,99}$/u.test(name) === false) {
    setFieldError(nameInput, "nameError", "Enter a name of 2–100 characters using letters, spaces, apostrophes or hyphens.");
  }
  if (/^01[0125][0-9]{8}$/.test(phone) === false) {
    setFieldError(phoneInput, "phoneError", "Enter an Egyptian mobile number, e.g. 01012345678 or +20 1012345678.");
  } else {
    for (var i = 0; i < contactList.length; i++) {
      if (contactList[i].phone === phone && i !== currentIndex) {
        setFieldError(phoneInput, "phoneError", "This phone number already belongs to another contact.");
        break;
      }
    }
  }
  if (email !== "" && (emailRegex.test(email) === false || email.length > 254 || email.split("@")[0].length > 64)) {
    setFieldError(emailInput, "emailError", "Enter a valid email address, e.g. name@example.com.");
  }
  if (addressInput.value.trim().length > 200) {
    setFieldError(addressInput, "addressError", "Use no more than 200 characters for the address.");
  }
  if (notesInput.value.trim().length > 500) {
    setFieldError(notesInput, "notesError", "Use no more than 500 characters for notes.");
  }

  var invalidInput = contactForm.querySelector(".is-invalid");
  if (invalidInput !== null) {
    invalidInput.focus();
    return false;
  }
  return true;
}

function setFieldError(input, errorId, message) {
  document.getElementById(errorId).textContent = message;
  input.classList.toggle("is-invalid", message !== "");
  input.setAttribute("aria-invalid", String(message !== ""));
}

function saveContacts() {
  try {
    localStorage.setItem("contactHubContacts", JSON.stringify(contactList));
    return true;
  } catch (error) {
    showMessage("error", "Could not save contacts", "Browser storage may be full or unavailable. Try a smaller photo or delete an unneeded contact.");
    return false;
  }
}

function showMessage(icon, title, text) {
  var target = document.body;
  if (modalElement.classList.contains("show")) {
    target = modalElement;
  }
  Swal.fire({ icon: icon, title: title, text: text, confirmButtonColor: "#6366f1", target: target });
}

function normalizePhone(value) {
  var phone = value.trim().replace(/[٠-٩]/g, function (digit) {
    return "٠١٢٣٤٥٦٧٨٩".indexOf(digit);
  });
  phone = phone.replace(/[\s()-]/g, "");
  if (phone.startsWith("+20")) {
    phone = "0" + phone.slice(3);
  } else if (phone.startsWith("0020")) {
    phone = "0" + phone.slice(4);
  }
  return phone;
}

// Keep the entered text as text when using innerHTML
function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
