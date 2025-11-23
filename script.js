let TARGET = 300;
let PREPARATION_TIME = 50;
let SITE_ONLINE = 604800;
const ADMIN_CODE = "1234&1234";
let contacts = JSON.parse(localStorage.getItem("contacts")) || [];
let downloadTimer = null;
let remainingTime = SITE_ONLINE;
let downloadAvailable = false;

updateStatus();
updateSiteTimeDisplay();
updateAdminContacts();
startDownloadTimer();

function updateStatus(){
    const added = contacts.length;
    const needed = TARGET - added;
    const progress = (added / TARGET) * 100;
    document.getElementById("targetCount").innerText = TARGET;
    document.getElementById("addedCount").innerText = added;
    document.getElementById("neededCount").innerText = needed;
    document.getElementById("progressBar").style.width = `${progress}%`;
}

function register(){
    let name = document.getElementById("name").value.trim();
    let phone = document.getElementById("phone").value.trim();
    if(!name || !phone || !phone.startsWith("+")) { 
        showNotification("Veuillez entrer un nom et un numéro valide.","error"); 
        return; 
    }
    const isDuplicate = contacts.some(c => c.phone === phone || c.name.toLowerCase() === name.toLowerCase());
    if(isDuplicate){ 
        showNotification("Nom ou numéro déjà utilisé. Veuillez changer.","warning"); 
        return; 
    }

    contacts.push({name, phone});    
    localStorage.setItem("contacts", JSON.stringify(contacts));    
    updateStatus();    
    showNotification("Contact ajouté avec succès!","success");    
    document.getElementById("name").value = "";    
    document.getElementById("phone").value = "";    
    updateAdminContacts();
}

function showNotification(message, type = "info"){
    const notification = document.getElementById("notification");
    notification.textContent = message;
    notification.style.borderLeftColor = 
        (type === "error") ? "#ff4757" :
        (type === "warning") ? "#ffa502" :
        (type === "success") ? "#2ed573" : "#00eaff";
    notification.style.transform = "translateX(0)";
    setTimeout(() => {
        notification.style.transform = "translateX(150%)";
    }, 3000);
}

function startDownloadTimer() {
    clearInterval(downloadTimer);
    remainingTime = SITE_ONLINE;
    
    downloadTimer = setInterval(() => {
        remainingTime--;
        updateSiteTimeDisplay();
        
        if (remainingTime <= 0) {
            clearInterval(downloadTimer);
            downloadAvailable = true;
            document.getElementById("userDownloadBtn").style.display = "block";
            showNotification("Le téléchargement est maintenant disponible!", "success");
        }
    }, 1000);
}

function updateSiteTimeDisplay() {
    const days = Math.floor(remainingTime / 86400);
    const hours = Math.floor((remainingTime % 86400) / 3600);
    const minutes = Math.floor((remainingTime % 3600) / 60);
    const seconds = remainingTime % 60;
    
    let timeString = "";
    if (days > 0) timeString += `${days}j `;
    if (hours > 0) timeString += `${hours}h `;
    if (minutes > 0) timeString += `${minutes}m `;
    timeString += `${seconds}s`;
    
    document.getElementById("siteTimeDisplay").textContent = timeString;

    if (remainingTime < 60) {
        document.getElementById("siteTimeDisplay").style.background =
        "linear-gradient(45deg, #ff0000, #ff8a00)";
    } else if (remainingTime < 300) {
        document.getElementById("siteTimeDisplay").style.background =
        "linear-gradient(45deg, #ff8a00, #ffcc00)";
    } else {
        document.getElementById("siteTimeDisplay").style.background =
        "linear-gradient(45deg, #00eaff, #8f00ff)";
    }
}

document.getElementById("controlToggle").addEventListener("click", () => {
    document.getElementById("controlPanel").style.display = "block"; 
    updateAdminContacts();
});

function verifyAdminCode(){
    const code = document.getElementById("adminCodeInput").value.trim();
    if(code === ADMIN_CODE){
        document.getElementById("adminControls").style.display = "block";
        document.getElementById("adminCodeInput").style.display = "none";
        event.target.style.display = "none";
        updateAdminContacts();
    } else alert("Code incorrect!");
}

function updateSettings(){
    const newTarget = parseInt(document.getElementById("targetInput").value);
    const newPrepTime = parseInt(document.getElementById("prepTimeInput").value);
    const newSiteTime = parseInt(document.getElementById("siteOnlineInput").value);
    
    if(!isNaN(newTarget)) TARGET = newTarget;
    if(!isNaN(newPrepTime)) PREPARATION_TIME = newPrepTime;
    if(!isNaN(newSiteTime)) {
        SITE_ONLINE = newSiteTime;
        remainingTime = SITE_ONLINE;
        startDownloadTimer();
    }
    updateSiteTimeDisplay();
    alert("Paramètres mis à jour!");
    updateStatus();
}

function resetAll(){
    if(confirm("Êtes-vous sûr de vouloir tout réinitialiser?")){
        contacts = []; 
        localStorage.removeItem("contacts");
        updateStatus(); 
        updateAdminContacts();
        alert("Tout a été réinitialisé!");
    }
}

function closeAdminPanel(){ 
    document.getElementById("controlPanel").style.display = "none"; 
}

function updateAdminContacts(){
    const container = document.getElementById("adminContacts");
    container.innerHTML = "";
    if(contacts.length === 0){ 
        container.innerHTML = "<p>Aucun contact collecté.</p>"; 
        return; 
    }
    contacts.forEach(c => {
        const div = document.createElement("div");
        div.textContent = `${c.name} - ${c.phone}`;
        div.style.padding = "3px 0"; 
        container.appendChild(div);
    });
}

function downloadVCFAdmin(){
    const uniqueContacts = removeDuplicates(contacts);
    if(uniqueContacts.length === 0){ 
        alert("Aucun contact à télécharger"); 
        return; 
    }
    let vcf = "";
    uniqueContacts.forEach(c => {
        vcf += `BEGIN:VCARD\nVERSION:3.0\nFN:${c.name}\nTEL:${c.phone}\nEND:VCARD\n`;
    });
    const blob = new Blob([vcf], {type: "text/vcard"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; 
    link.download = "contacts_collection.vcf"; 
    document.body.appendChild(link); 
    link.click(); 
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function downloadVCFUser(){
    if (!downloadAvailable) {
        showNotification("Le téléchargement n'est pas encore disponible. Temps restant: " + 
            document.getElementById("siteTimeDisplay").textContent, "warning");
        return;
    }
    const uniqueContacts = removeDuplicates(contacts);
    if(uniqueContacts.length === 0){ 
        showNotification("Aucun contact à télécharger", "error"); 
        return; 
    }
    let vcf = "";
    uniqueContacts.forEach(c => {
        vcf += `BEGIN:VCARD\nVERSION:3.0\nFN:${c.name}\nTEL:${c.phone}\nEND:VCARD\n`;
    });
    const blob = new Blob([vcf], {type: "text/vcard"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; 
    link.download = "contacts_collection.vcf"; 
    document.body.appendChild(link); 
    link.click(); 
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification("Fichier VCF téléchargé avec succès!", "success");
}

function removeDuplicates(contacts){
    const unique = []; 
    const seenPhones = new Set();
    contacts.forEach(c => { 
        if(!seenPhones.has(c.phone)){ 
            seenPhones.add(c.phone); 
            unique.push(c); 
        } 
    });
    return unique;
}