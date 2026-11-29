

/* =====================================================
   API
===================================================== */

const API_BASE = "https://borodat-panel.onrender.com";



/* =====================================================
   ADMIN AUTHENTICATION
===================================================== */

let currentAdminRole = null;

async function authRequest(path, options = {}) {
    const response = await fetch(API_BASE + path, {
        credentials: "same-origin",
        cache: "no-store",
        ...options,
        headers: {
            "Accept": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.error || data.message || "خطای ارتباط با سرور"
        );
    }

    return data;
}

function showAdminLogin(message = "") {
    document.getElementById("adminLogin").style.display = "flex";
    document.querySelector(".header").style.display = "none";
    document.querySelector(".container").style.display = "none";
    document.getElementById("adminLoginMessage").textContent = message;
}

function activateAdmin(role, username) {
    if (role !== "master" && role !== "admin2") {
        throw new Error("سطح دسترسی معتبر نیست.");
    }

    currentAdminRole = role;

    document.getElementById("adminLogin").style.display = "none";
    document.querySelector(".header").style.display = "flex";
    document.querySelector(".container").style.display = "block";
    document.getElementById("adminLogout").style.display = "inline-block";

    const status = document.getElementById("status");
    status.textContent =
        (role === "master" ? "مدیر کل: " : "مدیر محصولات: ") + username;

    const panels = Array.from(document.querySelectorAll(".container > section.panel"));
    const cards = document.querySelector(".container > .cards");

    if (role === "admin2") {
        if (cards) cards.style.display = "none";

        panels.forEach((panel, index) => {
            panel.style.display = (index === 1 || index === 2) ? "" : "none";
        });

        loadProductsOnly();
    } else {
        if (cards) cards.style.display = "";
        panels.forEach(panel => panel.style.display = "");
        loadDashboard();
    }
}

async function initializeAdmin() {
    showAdminLogin();

    try {
        const data = await authRequest("/api/auth/me");
        if (data.authenticated) {
            activateAdmin(data.role, data.username);
        }
    } catch (error) {
        showAdminLogin();
    }
}

document.getElementById("adminLoginForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const button = document.getElementById("adminLoginButton");
    const message = document.getElementById("adminLoginMessage");

    button.disabled = true;
    button.textContent = "در حال ورود...";
    message.textContent = "";

    try {
        const data = await authRequest("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: document.getElementById("adminUsername").value.trim(),
                password: document.getElementById("adminPassword").value
            })
        });

        document.getElementById("adminPassword").value = "";
        activateAdmin(data.role, data.username);
    } catch (error) {
        message.textContent = error.message || "ورود ناموفق بود.";
    } finally {
        button.disabled = false;
        button.textContent = "ورود";
    }
});

document.getElementById("adminLogout").addEventListener("click", async function() {
    try {
        await authRequest("/api/auth/logout", { method: "POST" });
    } catch (error) {
        console.error("Logout error:", error);
    }

    currentAdminRole = null;
    document.getElementById("adminLogout").style.display = "none";
    document.getElementById("adminPassword").value = "";
    showAdminLogin("از پنل خارج شدید.");
});

/* =====================================================
   DATA
===================================================== */


let dashboardData = {
requests:[],
chats:[],
products:[],
orders:[]
};

let selectedChat = null;
let sendingReply = false;
let loadingDashboard = false;


/* =====================================================
   API HELPER
===================================================== */

function api(path){

return API_BASE + path;

}


/* =====================================================
   SAFE JSON RESPONSE
===================================================== */

async function readJson(response){

const text = await response.text();

if(!text){

throw new Error("سرور پاسخ خالی برگرداند.");

}

let data;

try{

data = JSON.parse(text);

}catch(error){

console.error("INVALID SERVER RESPONSE:",text);

throw new Error("سرور پاسخ JSON معتبر برنگرداند.");

}

if(!response.ok){

throw new Error(
data.message ||
data.error ||
("خطای سرور: " + response.status)
);

}

return data;

}


/* =====================================================
   LOAD DASHBOARD
===================================================== */

async function loadDashboard(){

if(loadingDashboard){

return;

}

loadingDashboard = true;

const status =
document.getElementById("status");

status.textContent =
"در حال اتصال...";

status.style.color =
"#bcd0df";

try{

const response =
await fetch(
api("/api/admin/dashboard"),
{
method:"GET",
cache:"no-store",
headers:{
"Accept":"application/json"
}
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "پاسخ سرور معتبر نیست."
);

}

dashboardData = {

requests:
Array.isArray(data.requests)
? data.requests
:[],

chats:
Array.isArray(data.chats)
? data.chats
:[],

products:
Array.isArray(data.products)
? data.products
:[],

orders:
Array.isArray(data.orders)
? data.orders
:[]

};

renderAll();

status.textContent =
"● آنلاین";

status.style.color =
"#78e08f";

if(selectedChat){

const exists =
dashboardData.chats.some(
chat =>
String(chat.id) === String(selectedChat)
);

if(exists){

selectChat(selectedChat,false);

}else{

selectedChat = null;

document.getElementById(
"chatHeader"
).textContent =
"یک گفتگو را انتخاب کنید";

document.getElementById(
"messages"
).innerHTML =
'<div class="no-chat">برای مشاهده پیام‌ها یک گفتگو را انتخاب کنید.</div>';

}

}

}catch(error){

console.error(
"ADMIN CONNECTION ERROR:",
error
);

status.textContent =
"● خطا در اتصال";

status.style.color =
"#ff8b8b";

document.getElementById(
"requests"
).innerHTML =
'<div class="empty">دریافت درخواست‌ها انجام نشد.</div>';

document.getElementById(
"products"
).innerHTML =
'<div class="empty">دریافت محصولات انجام نشد.</div>';

document.getElementById(
"orders"
).innerHTML =
'<div class="empty">دریافت سفارش‌ها انجام نشد.</div>';

document.getElementById(
"chatUsers"
).innerHTML =
'<div class="empty">دریافت گفتگوها انجام نشد.</div>';

}finally{

loadingDashboard = false;

}

}


/* =====================================================
   LOAD PRODUCTS ONLY
===================================================== */

async function loadProductsOnly(){

const box =
document.getElementById("products");

box.innerHTML =
'<div class="empty">در حال دریافت محصولات...</div>';

try{

const response =
await fetch(
api("/api/products"),
{
method:"GET",
cache:"no-store",
headers:{
"Accept":"application/json"
}
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "دریافت محصولات ناموفق بود."
);

}

dashboardData.products =
Array.isArray(data.products)
? data.products
:[];

document.getElementById(
"productCount"
).textContent =
dashboardData.products.length;

renderProducts();

}catch(error){

console.error(
"PRODUCT LOAD ERROR:",
error
);

box.innerHTML =
'<div class="empty">دریافت محصولات انجام نشد.</div>';

}

}


/* =====================================================
   RENDER ALL
===================================================== */

function renderAll(){

document.getElementById(
"requestCount"
).textContent =
dashboardData.requests.length;

document.getElementById(
"chatCount"
).textContent =
dashboardData.chats.length;

document.getElementById(
"productCount"
).textContent =
dashboardData.products.length;

document.getElementById(
"orderCount"
).textContent =
dashboardData.orders.length;

renderRequests();

renderProducts();

renderOrders();

renderChats();

}


/* =====================================================
   REQUESTS
===================================================== */

function renderRequests(){

const box =
document.getElementById("requests");

if(!dashboardData.requests.length){

box.innerHTML =
'<div class="empty">درخواستی ثبت نشده است.</div>';

return;

}

box.innerHTML = `

<table>

<thead>

<tr>
<th>نام</th>
<th>شماره</th>
<th>خدمت</th>
<th>توضیحات</th>
<th>زمان</th>
<th>وضعیت</th>
<th>عملیات</th>
</tr>

</thead>

<tbody>

${dashboardData.requests.map(item => `

<tr>

<td>
${escapeHtml(item.name)}
</td>

<td dir="ltr">
${escapeHtml(item.phone)}
</td>

<td>
${escapeHtml(item.service)}
</td>

<td>
${escapeHtml(item.description || "-")}
</td>

<td dir="ltr">
${escapeHtml(item.created_at)}
</td>

<td>

<span class="badge">
${escapeHtml(item.status || "new")}
</span>

</td>

<td>

<div class="actions">

<button
type="button"
onclick="updateRequest('${escapeJs(item.id)}','done')"
>
انجام شد
</button>

<button
type="button"
onclick="updateRequest('${escapeJs(item.id)}','processing')"
>
در حال انجام
</button>

</div>

</td>

</tr>

`).join("")}

</tbody>

</table>

`;

}


/* =====================================================
   PRODUCTS
===================================================== */


async function loadVideos(){
    const box = document.getElementById("videos");
    if(!box) return;

    try{
        const res = await fetch(API_BASE + "/api/videos");
        if(!res.ok) throw new Error("خطا در دریافت ویدیوها");

        const data = await res.json();
        const videos = Array.isArray(data) ? data : (data.videos || []);

        renderVideos(videos);
    }catch(err){
        console.error(err);
        box.innerHTML = '<div class="empty">خطا در دریافت ویدیوها</div>';
    }
}

function renderVideos(videos){
    const box = document.getElementById("videos");
    if(!box) return;

    if(!videos.length){
        box.innerHTML = '<div class="empty">هنوز ویدیویی ثبت نشده است.</div>';
        return;
    }

    box.innerHTML = `
        <div style="overflow-x:auto">
        <table>
            <thead>
                <tr>
                    <th>کاور</th>
                    <th>عنوان</th>
                    <th>توضیحات</th>
                    <th>ویدیو</th>
                    <th>عملیات</th>
                </tr>
            </thead>
            <tbody>
                ${videos.map(video => `
                    <tr>
                        <td>
                            ${
                                video.cover
                                ? `<img class="video-cover" src="${escapeHtml(video.cover)}" alt="">`
                                : `<div class="video-cover"></div>`
                            }
                        </td>
                        <td><strong>${escapeHtml(video.title || "")}</strong></td>
                        <td>${escapeHtml(video.description || "")}</td>
                        <td>
                            <span class="video-ready">
                                ▶️ ویدیو آماده پخش
                            </span>
                        </td>
                        <td>
                            <button class="edit" onclick="editVideo('${escapeJs(video.id)}')">
                                ✏️ ویرایش
                            </button>
                            <button class="danger" onclick="deleteVideo('${escapeJs(video.id)}')">
                                🗑 حذف
                            </button>
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
        </div>
    `;
}

async function addVideo(){
    const title = document.getElementById("videoTitle").value.trim();
    const description = document.getElementById("videoDescription").value.trim();
    const videoFile = document.getElementById("videoFile").files[0];
    const coverFile = document.getElementById("videoCoverFile").files[0];
    const status = document.getElementById("videoUploadStatus");

    if(!title || !videoFile){
        alert("عنوان و فایل ویدیو را انتخاب کنید.");
        return;
    }

    if(!videoFile.type.startsWith("video/")){
        alert("فایل انتخاب‌شده باید ویدیو باشد.");
        return;
    }

    if(coverFile && !coverFile.type.startsWith("image/")){
        alert("فایل کاور باید تصویر باشد.");
        return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("video", videoFile);

    if(coverFile){
        formData.append("cover", coverFile);
    }

    try{
        status.textContent = "⏳ در حال آپلود ویدیو...";

        const res = await fetch(API_BASE + "/api/admin/videos", {
            method:"POST",
            body:formData
        });

        const responseText = await res.text();

        let data = {};
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            throw new Error(
                "خطای سرور (" + res.status + "): " +
                responseText.slice(0, 300)
            );
        }

        if(!res.ok){
            throw new Error(
                data.message ||
                data.error ||
                "آپلود ویدیو ناموفق بود"
            );
        }

        document.getElementById("videoTitle").value = "";
        document.getElementById("videoDescription").value = "";
        document.getElementById("videoFile").value = "";
        document.getElementById("videoCoverFile").value = "";
        status.textContent = "";

        await loadVideos();

        alert("ویدیو با موفقیت آپلود و اضافه شد.");

    }catch(err){
        console.error(err);
        status.textContent = "";
        alert(err.message || "خطا در آپلود ویدیو");
    }
}
async function editVideo(id){
    try{
        const res = await fetch(API_BASE + "/api/videos");

        if(!res.ok){
            throw new Error("خطا در دریافت اطلاعات ویدیو");
        }

        const data = await res.json();
        const videos = Array.isArray(data)
            ? data
            : (data.videos || []);

        const video = videos.find(
            v => String(v.id) === String(id)
        );

        if(!video){
            alert("ویدیو پیدا نشد.");
            return;
        }

        const title = prompt(
            "عنوان ویدیو:",
            video.title || ""
        );

        if(title === null) return;

        const description = prompt(
            "توضیحات ویدیو:",
            video.description || ""
        );

        if(description === null) return;

        if(!title.trim()){
            alert("عنوان ویدیو نمی‌تواند خالی باشد.");
            return;
        }

        const videoFileInput =
            document.getElementById("videoFile");

        const coverFileInput =
            document.getElementById("videoCoverFile");

        videoFileInput.value = "";
        coverFileInput.value = "";

        const chooseFiles = confirm(
            "آیا می‌خواهید فایل ویدیو یا کاور را هم از گالری تغییر دهید؟"
        );

        if(chooseFiles){
            videoFileInput.click();

            await new Promise(resolve => {
                videoFileInput.addEventListener(
                    "change",
                    resolve,
                    { once:true }
                );
            });

            if(videoFileInput.files[0]){
                const selected =
                    videoFileInput.files[0];

                if(!selected.type.startsWith("video/")){
                    alert("فایل انتخاب‌شده باید ویدیو باشد.");
                    return;
                }
            }

            coverFileInput.click();

            await new Promise(resolve => {
                coverFileInput.addEventListener(
                    "change",
                    resolve,
                    { once:true }
                );
            });

            if(coverFileInput.files[0]){
                const selected =
                    coverFileInput.files[0];

                if(!selected.type.startsWith("image/")){
                    alert("فایل کاور باید تصویر باشد.");
                    return;
                }
            }
        }

        const formData = new FormData();

        formData.append(
            "title",
            title.trim()
        );

        formData.append(
            "description",
            description.trim()
        );

        if(videoFileInput.files[0]){
            formData.append(
                "video",
                videoFileInput.files[0]
            );
        }

        if(coverFileInput.files[0]){
            formData.append(
                "cover",
                coverFileInput.files[0]
            );
        }

        const status =
            document.getElementById("videoUploadStatus");

        status.textContent =
            "⏳ در حال ذخیره تغییرات...";

        const update = await fetch(
            API_BASE +
            "/api/admin/videos/" +
            encodeURIComponent(id),
            {
                method:"PATCH",
                body:formData
            }
        );

        const result = await update.json();

        if(!update.ok){
            throw new Error(
                result.message ||
                result.error ||
                "ویرایش ناموفق بود"
            );
        }

        videoFileInput.value = "";
        coverFileInput.value = "";
        status.textContent = "";

        await loadVideos();

        alert("ویدیو با موفقیت ویرایش شد.");

    }catch(err){
        console.error(err);

        const status =
            document.getElementById("videoUploadStatus");

        if(status){
            status.textContent = "";
        }

        alert(
            err.message ||
            "خطا در ویرایش ویدیو"
        );
    }
}

async function deleteVideo(id){
    if(!confirm("آیا از حذف این ویدیو مطمئن هستید؟")) return;

    try{
        const res = await fetch(API_BASE + "/api/admin/videos/" + encodeURIComponent(id), {
            method:"DELETE"
        });

        const data = await res.json();

        if(!res.ok){
            throw new Error(data.error || "حذف ویدیو ناموفق بود");
        }

        await loadVideos();
        alert("ویدیو حذف شد.");

    }catch(err){
        console.error(err);
        alert(err.message || "خطا در حذف ویدیو");
    }
}

function renderProducts(){

const box =
document.getElementById("products");

if(!box){

return;

}

if(!dashboardData.products.length){

box.innerHTML =
'<div class="empty">محصولی ثبت نشده است.</div>';

return;

}

box.innerHTML = `

<table>

<thead>

<tr>
<th>نام</th>
<th>دسته‌بندی</th>
<th>قیمت</th>
<th>موجودی</th>
<th>عملیات</th>
</tr>

</thead>

<tbody>

${dashboardData.products.map(product => `

<tr>

<td>
${escapeHtml(product.name)}
</td>

<td>
${escapeHtml(product.category)}
</td>

<td>
${escapeHtml(product.price)}
</td>

<td>
${escapeHtml(product.stock)}
</td>

<td>

<div class="actions">

<button
type="button"
onclick="editProduct('${escapeJs(product.id)}')"
>
ویرایش
</button>

<button
type="button"
onclick="deleteProduct('${escapeJs(product.id)}')"
>
حذف
</button>

</div>

</td>

</tr>

`).join("")}

</tbody>

</table>

`;

}


/* =====================================================
   ORDERS
===================================================== */

function renderOrders(){

const box =
document.getElementById("orders");

if(!dashboardData.orders.length){

box.innerHTML =
'<div class="empty">سفارشی ثبت نشده است.</div>';

return;

}

box.innerHTML = `

<table>

<thead>

<tr>
<th>نام</th>
<th>شماره</th>
<th>محصول</th>
<th>تعداد</th>
<th>آدرس</th>
<th>کد پستی</th>
<th>زمان</th>
<th>وضعیت</th>
<th>عملیات</th>
</tr>

</thead>

<tbody>

${dashboardData.orders.map(order => {

const address =
order.address ||
order.shipping_address ||
order.delivery_address ||
order.customer_address ||
"-";

const postalCode =
order.postal_code ||
order.postcode ||
order.zip_code ||
order.zip ||
order.postalCode ||
"-";

return `

<tr>

<td>
${escapeHtml(order.name)}
</td>

<td dir="ltr">
${escapeHtml(order.phone)}
</td>

<td>
${escapeHtml(order.product_name)}
</td>

<td>
${escapeHtml(order.quantity)}
</td>

<td class="order-address">

<div class="order-info">

<span class="order-info-label">
📍 آدرس تحویل
</span>

<span class="order-info-value">
${escapeHtml(address)}
</span>

</div>

</td>

<td>

<span class="order-postal">
${escapeHtml(postalCode)}
</span>

</td>

<td dir="ltr">
${escapeHtml(order.created_at)}
</td>

<td>

<span class="badge">
${escapeHtml(order.status || "new")}
</span>

</td>

<td>

<div class="actions">

<button
type="button"
onclick="updateOrder('${escapeJs(order.id)}','processing')"
>
در حال انجام
</button>

<button
type="button"
onclick="updateOrder('${escapeJs(order.id)}','done')"
>
تکمیل شد
</button>

</div>

</td>

</tr>

`;

}).join("")}

</tbody>

</table>

`;

}


/* =====================================================
   CHATS
===================================================== */

function renderChats(){

const box =
document.getElementById("chatUsers");

if(!dashboardData.chats.length){

box.innerHTML =
'<div class="empty">هنوز گفتگویی ثبت نشده است.</div>';

return;

}

const sortedChats =
[...dashboardData.chats].sort(
(a,b) =>
String(b.updated_at || "")
.localeCompare(
String(a.updated_at || "")
)
);

box.innerHTML =
sortedChats.map(chat => `

<div
class="chat-user ${
String(selectedChat) === String(chat.id)
? "active"
: ""
}"
onclick="selectChat('${escapeJs(chat.id)}')"
>

<strong>
${escapeHtml(chat.name || "مشتری")}
</strong>

<small dir="ltr">
${escapeHtml(chat.phone || "")}
</small>

</div>

`).join("");

}


/* =====================================================
   SELECT CHAT
===================================================== */

function selectChat(id,scroll=true){

selectedChat = id;

renderChats();

const chat =
dashboardData.chats.find(
item =>
String(item.id) === String(id)
);

const header =
document.getElementById("chatHeader");

const box =
document.getElementById("messages");

if(!chat){

header.textContent =
"گفتگو پیدا نشد";

box.innerHTML =
'<div class="no-chat">گفتگو پیدا نشد.</div>';

return;

}

header.textContent =
(chat.name || "مشتری") +
" — " +
(chat.phone || "");

const messages =
Array.isArray(chat.messages)
? chat.messages
:[];

if(!messages.length){

box.innerHTML =
'<div class="no-chat">هنوز پیامی ثبت نشده است.</div>';

return;

}

box.innerHTML =
messages.map(
message => `

<div class="msg ${
message.sender === "admin"
? "admin"
: "customer"
}">

${escapeHtml(message.message)}

<span class="msg-time">
${escapeHtml(message.created_at || "")}
</span>

</div>

`
).join("");

if(scroll){

requestAnimationFrame(() => {

box.scrollTop =
box.scrollHeight;

});

}

}


/* =====================================================
   SEND REPLY
===================================================== */

async function sendReply(){

if(sendingReply){

return;

}

if(!selectedChat){

alert(
"ابتدا یک گفتگو را انتخاب کنید."
);

return;

}

const input =
document.getElementById("replyInput");

const button =
document.getElementById("replyButton");

const message =
input.value.trim();

if(!message){

return;

}

sendingReply = true;

button.disabled = true;

button.textContent =
"در حال ارسال...";

try{

const response =
await fetch(
api("/api/admin/chat/reply"),
{
method:"POST",
headers:{
"Content-Type":"application/json",
"Accept":"application/json"
},
body:JSON.stringify({
chat_id:selectedChat,
message:message
})
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "ارسال پاسخ ناموفق بود."
);

}

input.value = "";

await loadDashboard();
loadVideos();

if(selectedChat){

selectChat(
selectedChat,
true
);

}

}catch(error){

console.error(
"SEND REPLY ERROR:",
error
);

alert(
error.message ||
"ارسال پاسخ ناموفق بود."
);

}finally{

sendingReply = false;

button.disabled = false;

button.textContent =
"ارسال";

}

}


/* =====================================================
   ENTER TO SEND
===================================================== */

document
.getElementById("replyInput")
.addEventListener(
"keydown",
function(event){

if(
event.key === "Enter" &&
!event.shiftKey
){

event.preventDefault();

sendReply();

}

}
);


/* =====================================================
   ADD PRODUCT
===================================================== */

document
.getElementById("productForm")
.addEventListener(
"submit",
async function(e){

e.preventDefault();

const messageBox =
document.getElementById("productMessage");

const addButton =
document.getElementById("addProductButton");

const payload = {

name:
document.getElementById("productName").value.trim(),

price:
document.getElementById("productPrice").value.trim(),

stock:
document.getElementById("productStock").value.trim(),

category:
document.getElementById("productCategory").value.trim(),

image:
document.getElementById("productImage").value.trim(),

description:
document.getElementById("productDescription").value.trim()

};

addButton.disabled = true;

addButton.textContent =
"در حال ثبت...";

messageBox.className =
"message";

messageBox.textContent = "";

try{

const response =
await fetch(
api("/api/admin/products"),
{
method:"POST",
headers:{
"Content-Type":"application/json",
"Accept":"application/json"
},
body:JSON.stringify(payload)
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "ثبت محصول ناموفق بود."
);

}

if(data.product){

dashboardData.products.unshift(
data.product
);

}

messageBox.className =
"message success";

messageBox.textContent =
"محصول با موفقیت اضافه شد.";

this.reset();

document.getElementById(
"productStock"
).value = "0";

document.getElementById(
"productCount"
).textContent =
dashboardData.products.length;

renderProducts();

setTimeout(
() => loadDashboard(),
500
);

}catch(error){

console.error(
"ADD PRODUCT ERROR:",
error
);

messageBox.className =
"message error";

messageBox.textContent =
error.message ||
"ثبت محصول ناموفق بود.";

}finally{

addButton.disabled = false;

addButton.textContent =
"➕ افزودن محصول";

}

}
);


/* =====================================================
   DELETE PRODUCT
===================================================== */

async function deleteProduct(id){

if(!confirm(
"این محصول حذف شود؟"
)){

return;

}

try{

const response =
await fetch(
api("/api/admin/products/" + encodeURIComponent(id)),
{
method:"DELETE",
headers:{
"Accept":"application/json"
}
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "حذف محصول ناموفق بود."
);

}

dashboardData.products =
dashboardData.products.filter(
product =>
String(product.id) !== String(id)
);

document.getElementById(
"productCount"
).textContent =
dashboardData.products.length;

renderProducts();

}catch(error){

console.error(
"DELETE PRODUCT ERROR:",
error
);

alert(
error.message ||
"حذف محصول ناموفق بود."
);

}

}


/* =====================================================
   EDIT PRODUCT
===================================================== */

async function editProduct(id){

const product =
dashboardData.products.find(
item =>
String(item.id) === String(id)
);

if(!product){

return;

}

const name =
prompt(
"نام محصول:",
product.name || ""
);

if(name === null){

return;

}

const price =
prompt(
"قیمت:",
product.price || ""
);

if(price === null){

return;

}

const stock =
prompt(
"موجودی:",
product.stock || "0"
);

if(stock === null){

return;

}

const category =
prompt(
"دسته‌بندی:",
product.category || ""
);

if(category === null){

return;

}

try{

const response =
await fetch(
api("/api/admin/products/" + encodeURIComponent(id)),
{
method:"PATCH",
headers:{
"Content-Type":"application/json",
"Accept":"application/json"
},
body:JSON.stringify({

name:name.trim(),

price:price.trim(),

stock:stock.trim(),

category:category.trim()

})
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "ویرایش ناموفق بود."
);

}

const index =
dashboardData.products.findIndex(
item =>
String(item.id) === String(id)
);

if(index !== -1){

dashboardData.products[index] = {

...dashboardData.products[index],

name:name.trim(),

price:price.trim(),

stock:stock.trim(),

category:category.trim()

};

}

renderProducts();

}catch(error){

console.error(
"EDIT PRODUCT ERROR:",
error
);

alert(
error.message ||
"ویرایش ناموفق بود."
);

}

}


/* =====================================================
   UPDATE ORDER
===================================================== */

async function updateOrder(id,status){

try{

const response =
await fetch(
api("/api/admin/orders/" + encodeURIComponent(id)),
{
method:"PATCH",
headers:{
"Content-Type":"application/json",
"Accept":"application/json"
},
body:JSON.stringify({
status:status
})
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "تغییر وضعیت ناموفق بود."
);

}

const order =
dashboardData.orders.find(
item =>
String(item.id) === String(id)
);

if(order){

order.status = status;

}

renderOrders();

}catch(error){

console.error(
"UPDATE ORDER ERROR:",
error
);

alert(
error.message ||
"تغییر وضعیت ناموفق بود."
);

}

}


/* =====================================================
   UPDATE REQUEST
===================================================== */

async function updateRequest(id,status){

try{

const response =
await fetch(
api("/api/admin/requests/" + encodeURIComponent(id)),
{
method:"PATCH",
headers:{
"Content-Type":"application/json",
"Accept":"application/json"
},
body:JSON.stringify({
status:status
})
}
);

const data =
await readJson(response);

if(!data || data.success !== true){

throw new Error(
data && data.message
? data.message
: "تغییر وضعیت ناموفق بود."
);

}

const item =
dashboardData.requests.find(
request =>
String(request.id) === String(id)
);

if(item){

item.status = status;

}

renderRequests();

}catch(error){

console.error(
"UPDATE REQUEST ERROR:",
error
);

alert(
error.message ||
"تغییر وضعیت ناموفق بود."
);

}

}


/* =====================================================
   ESCAPE HTML
===================================================== */

function escapeHtml(value){

return String(value ?? "")
.replace(/&/g,"&amp;")
.replace(/</g,"&lt;")
.replace(/>/g,"&gt;")
.replace(/"/g,"&quot;")
.replace(/'/g,"&#039;");

}


/* =====================================================
   ESCAPE JAVASCRIPT STRING
===================================================== */

function escapeJs(value){

return String(value ?? "")
.replace(/\\/g,"\\\\")
.replace(/'/g,"\\'")
.replace(/\r/g,"\\r")
.replace(/\n/g,"\\n");

}


/* =====================================================
   START
===================================================== */

document.addEventListener(
"DOMContentLoaded",
function(){
initializeAdmin();
}
);

