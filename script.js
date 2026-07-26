"use strict";

/*
=========================================================
ALIPSTR ADMIN PANEL
CRUD PRODUCTS - SUPABASE
=========================================================

Tabel Supabase:
products

Kolom yang digunakan:
id
category
name
uid
uid_type
price
description
image
status
created_at
updated_at

Kategori:
uid
accounts
scripts

Status:
available
sold
hidden
=========================================================
*/


/* ======================================================
   SUPABASE CONFIGURATION
   GANTI DENGAN DATA PROJECT SUPABASE KAMU
   ====================================================== */

const SUPABASE_URL = "https://supabase.com/dashboard/project/ddxzijwoldjaxejdykea";
const SUPABASE_ANON_KEY = "sb_publishable_Sv7Fg369WyrjyRkJYaDyUA_UtoaOoAJ";


/* ======================================================
   ADMIN LOGIN
   GANTI USERNAME DAN PASSWORD
   ====================================================== */

const ADMIN_USERNAME = "admin66";
const ADMIN_PASSWORD = "admin12397";


/* ======================================================
   SUPABASE CLIENT
   ====================================================== */

let supabaseClient = null;


/* ======================================================
   APPLICATION STATE
   ====================================================== */

const state = {

    products: [],

    currentRoute: "dashboard",

    editingProductId: null,

    deletingProductId: null,

    isLoggedIn: false,

    initialized: false

};


/* ======================================================
   DOM HELPER
   ====================================================== */

function $(selector) {
    return document.querySelector(selector);
}


function $all(selector) {
    return Array.from(document.querySelectorAll(selector));
}


/* ======================================================
   ESCAPE HTML
   ====================================================== */

function escapeHTML(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* ======================================================
   FORMAT RUPIAH
   ====================================================== */

function formatRupiah(value) {

    const number = Number(value) || 0;

    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(number);

}


/* ======================================================
   CATEGORY LABEL
   ====================================================== */

function getCategoryLabel(category) {

    const labels = {

        uid: "UID Free Fire",

        accounts: "Akun Free Fire",

        scripts: "Script Generator"

    };

    return labels[category] || category || "Produk";

}


/* ======================================================
   STATUS LABEL
   ====================================================== */

function getStatusLabel(status) {

    const labels = {

        available: "Tersedia",

        sold: "Terjual",

        hidden: "Disembunyikan"

    };

    return labels[status] || status || "Tidak diketahui";

}


/* ======================================================
   TOAST
   ====================================================== */

function showToast(message, type = "success") {

    const container = $("#toast-container");

    if (!container) {
        alert(message);
        return;
    }

    const toast = document.createElement("div");

    toast.className = `toast toast-${type}`;

    toast.innerHTML = `
        <div class="toast-content">
            <strong>${escapeHTML(message)}</strong>
        </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {

        toast.classList.add("toast-hide");

        setTimeout(() => {

            toast.remove();

        }, 300);

    }, 3000);

}


/* ======================================================
   SYSTEM MODAL
   ====================================================== */

function showSystemModal(title, message, icon = "ℹ️") {

    const modal = $("#system-modal");

    if (!modal) {
        alert(`${title}\n\n${message}`);
        return;
    }

    const titleElement = $("#system-modal-title");

    const messageElement = $("#system-modal-message");

    const iconElement = $("#system-modal-icon");

    if (titleElement) {
        titleElement.textContent = title;
    }

    if (messageElement) {
        messageElement.textContent = message;
    }

    if (iconElement) {
        iconElement.textContent = icon;
    }

    modal.hidden = false;

    document.body.classList.add("modal-open");

}


function closeSystemModal() {

    const modal = $("#system-modal");

    if (!modal) {
        return;
    }

    modal.hidden = true;

    document.body.classList.remove("modal-open");

}


/* ======================================================
   SUPABASE INITIALIZATION
   ====================================================== */

function initializeSupabase() {

    if (typeof window.supabase === "undefined") {

        console.error(
            "Supabase JS belum dimuat. Pastikan CDN Supabase diletakkan sebelum script.js."
        );

        updateDatabaseStatus(
            false,
            "Supabase JS belum dimuat."
        );

        return false;

    }


    if (
        !SUPABASE_URL ||
        SUPABASE_URL.includes("MASUKKAN_") ||
        !SUPABASE_ANON_KEY ||
        SUPABASE_ANON_KEY.includes("MASUKKAN_")
    ) {

        console.warn(
            "Supabase URL atau ANON KEY belum diisi."
        );

        updateDatabaseStatus(
            false,
            "Konfigurasi Supabase belum diisi."
        );

        return false;

    }


    try {

        supabaseClient = window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_ANON_KEY
        );

        return true;

    } catch (error) {

        console.error(
            "Gagal membuat Supabase client:",
            error
        );

        updateDatabaseStatus(
            false,
            "Gagal membuat koneksi Supabase."
        );

        return false;

    }

}


/* ======================================================
   DATABASE STATUS
   ====================================================== */

function updateDatabaseStatus(connected, message) {

    const dot = $("#database-status-dot");

    const text = $("#database-status-text");

    const lastSync = $("#database-last-sync");


    if (dot) {

        dot.classList.toggle(
            "status-connected",
            connected
        );

        dot.classList.toggle(
            "status-error",
            !connected
        );

    }


    if (text) {

        text.textContent = connected
            ? "Database Terhubung"
            : "Database Tidak Terhubung";

    }


    if (lastSync) {

        lastSync.textContent =
            message ||
            (
                connected
                    ? `Sinkronisasi terakhir: ${new Date().toLocaleString("id-ID")}`
                    : "Gagal melakukan sinkronisasi."
            );

    }

}


/* ======================================================
   LOAD PRODUCTS
   ====================================================== */

async function loadProducts() {

    if (!supabaseClient) {

        state.products = [];

        renderAll();

        return;

    }


    try {

        updateDatabaseStatus(
            true,
            "Mengambil data produk..."
        );


        const {
            data,
            error
        } = await supabaseClient

            .from("products")

            .select("*")

            .order(
                "created_at",
                {
                    ascending: false
                }
            );


        if (error) {

            throw error;

        }


        state.products = Array.isArray(data)
            ? data
            : [];


        updateDatabaseStatus(
            true,
            `Sinkronisasi terakhir: ${new Date().toLocaleString("id-ID")}`
        );


        renderAll();


    } catch (error) {

        console.error(
            "Gagal mengambil produk:",
            error
        );


        updateDatabaseStatus(
            false,
            error.message || "Gagal mengambil data produk."
        );


        showToast(
            "Gagal mengambil data produk dari database.",
            "error"
        );

    }

}


/* ======================================================
   CREATE PRODUCT
   ====================================================== */

async function createProduct(productData) {

    if (!supabaseClient) {

        showToast(
            "Supabase belum terhubung.",
            "error"
        );

        return false;

    }


    try {

        const payload = {

            category: productData.category,

            name: productData.name,

            uid: productData.uid || null,

            uid_type: productData.uidType || null,

            price: Number(productData.price) || 0,

            description: productData.description || "",

            image: productData.image || null,

            status: productData.status || "available"

        };


        const {
            data,
            error
        } = await supabaseClient

            .from("products")

            .insert([payload])

            .select()

            .single();


        if (error) {

            throw error;

        }


        if (data) {

            state.products.unshift(data);

        }


        closeProductModal();

        renderAll();


        showToast(
            "Produk berhasil ditambahkan.",
            "success"
        );


        return true;


    } catch (error) {

        console.error(
            "CREATE PRODUCT ERROR:",
            error
        );


        showProductFormError(
            error.message ||
            "Gagal menambahkan produk."
        );


        return false;

    }

}


/* ======================================================
   UPDATE PRODUCT
   ====================================================== */

async function updateProduct(productId, productData) {

    if (!supabaseClient) {

        showToast(
            "Supabase belum terhubung.",
            "error"
        );

        return false;

    }


    try {

        const payload = {

            category: productData.category,

            name: productData.name,

            uid: productData.uid || null,

            uid_type: productData.uidType || null,

            price: Number(productData.price) || 0,

            description: productData.description || "",

            image: productData.image || null,

            status: productData.status || "available",

            updated_at: new Date().toISOString()

        };


        const {
            data,
            error
        } = await supabaseClient

            .from("products")

            .update(payload)

            .eq("id", productId)

            .select()

            .single();


        if (error) {

            throw error;

        }


        const index = state.products.findIndex(
            product =>
                String(product.id) === String(productId)
        );


        if (index !== -1) {

            state.products[index] = data;

        }


        closeProductModal();

        renderAll();


        showToast(
            "Produk berhasil diperbarui.",
            "success"
        );


        return true;


    } catch (error) {

        console.error(
            "UPDATE PRODUCT ERROR:",
            error
        );


        showProductFormError(
            error.message ||
            "Gagal memperbarui produk."
        );


        return false;

    }

}


/* ======================================================
   DELETE PRODUCT
   ====================================================== */

async function deleteProduct(productId) {

    if (!supabaseClient) {

        showToast(
            "Supabase belum terhubung.",
            "error"
        );

        return false;

    }


    try {

        const {
            error
        } = await supabaseClient

            .from("products")

            .delete()

            .eq("id", productId);


        if (error) {

            throw error;

        }


        state.products =
            state.products.filter(
                product =>
                    String(product.id) !== String(productId)
            );


        closeDeleteModal();

        renderAll();


        showToast(
            "Produk berhasil dihapus.",
            "success"
        );


        return true;


    } catch (error) {

        console.error(
            "DELETE PRODUCT ERROR:",
            error
        );


        showToast(
            error.message ||
            "Gagal menghapus produk.",
            "error"
        );


        return false;

    }

}


/* ======================================================
   FORM -> PRODUCT DATA
   ====================================================== */

function getProductFormData() {

    const form = $("#product-form");

    if (!form) {
        return null;
    }


    const formData = new FormData(form);


    return {

        category:
            String(
                formData.get("category") || ""
            ).trim(),

        name:
            String(
                formData.get("name") || ""
            ).trim(),

        uid:
            String(
                formData.get("uid") || ""
            ).trim(),

        uidType:
            String(
                formData.get("uidType") || ""
            ).trim(),

        price:
            Number(
                formData.get("price") || 0
            ),

        description:
            String(
                formData.get("description") || ""
            ).trim(),

        image:
            String(
                formData.get("image") || ""
            ).trim(),

        status:
            String(
                formData.get("status") || "available"
            ).trim()

    };

}


/* ======================================================
   VALIDATE PRODUCT
   ====================================================== */

function validateProduct(product) {

    if (!product.category) {

        return "Pilih jenis produk.";

    }


    if (
        ![
            "uid",
            "accounts",
            "scripts"
        ].includes(product.category)
    ) {

        return "Jenis produk tidak valid.";

    }


    if (!product.name) {

        return "Nama produk wajib diisi.";

    }


    if (
        !Number.isFinite(product.price) ||
        product.price < 0
    ) {

        return "Harga produk tidak valid.";

    }


    if (!product.description) {

        return "Keterangan produk wajib diisi.";

    }


    if (
        product.category === "uid" &&
        !product.uid
    ) {

        return "ID UID wajib diisi.";

    }


    return null;

}


/* ======================================================
   PRODUCT FORM SUBMIT
   ====================================================== */

async function handleProductSubmit(event) {

    event.preventDefault();


    const product = getProductFormData();


    if (!product) {
        return;
    }


    const validationError =
        validateProduct(product);


    if (validationError) {

        showProductFormError(
            validationError
        );

        return;

    }


    hideProductFormError();


    const submitButton =
        $("#product-submit");


    if (submitButton) {

        submitButton.disabled = true;

        submitButton.textContent =
            state.editingProductId
                ? "Menyimpan Perubahan..."
                : "Menambahkan Produk...";

    }


    let success = false;


    if (state.editingProductId) {

        success = await updateProduct(
            state.editingProductId,
            product
        );

    } else {

        success = await createProduct(
            product
        );

    }


    if (submitButton) {

        submitButton.disabled = false;

        submitButton.textContent =
            "Simpan Produk";

    }


    if (!success) {
        return;
    }

}


/* ======================================================
   OPEN ADD MODAL
   ====================================================== */

function openAddProductModal(category = "") {

    const modal = $("#product-modal");

    const form = $("#product-form");

    if (!modal || !form) {
        return;
    }


    state.editingProductId = null;


    form.reset();


    const productId =
        $("#product-id");

    if (productId) {

        productId.value = "";

    }


    const categoryInput =
        $("#product-category");

    if (categoryInput) {

        categoryInput.value =
            category || "";

    }


    const title =
        $("#product-modal-title");

    if (title) {

        title.textContent =
            "Tambah Produk";

    }


    const submit =
        $("#product-submit");

    if (submit) {

        submit.textContent =
            "Simpan Produk";

    }


    hideProductFormError();

    updateConditionalFields();


    modal.hidden = false;

    document.body.classList.add(
        "modal-open"
    );

}


/* ======================================================
   OPEN EDIT MODAL
   ====================================================== */

function openEditProductModal(productId) {

    const product =
        state.products.find(
            item =>
                String(item.id) === String(productId)
        );


    if (!product) {

        showToast(
            "Produk tidak ditemukan.",
            "error"
        );

        return;

    }


    const modal =
        $("#product-modal");

    const form =
        $("#product-form");


    if (!modal || !form) {
        return;
    }


    state.editingProductId =
        product.id;


    $("#product-id").value =
        product.id;


    $("#product-category").value =
        product.category || "";


    $("#product-name").value =
        product.name || "";


    $("#product-uid").value =
        product.uid || "";


    $("#product-uid-type").value =
        product.uid_type || "";


    $("#product-price").value =
        product.price || 0;


    $("#product-description").value =
        product.description || "";


    $("#product-image").value =
        product.image || "";


    $("#product-status").value =
        product.status || "available";


    const title =
        $("#product-modal-title");

    if (title) {

        title.textContent =
            "Edit Produk";

    }


    const submit =
        $("#product-submit");

    if (submit) {

        submit.textContent =
            "Simpan Perubahan";

    }


    hideProductFormError();

    updateConditionalFields();


    modal.hidden = false;

    document.body.classList.add(
        "modal-open"
    );

}


/* ======================================================
   CLOSE PRODUCT MODAL
   ====================================================== */

function closeProductModal() {

    const modal =
        $("#product-modal");

    if (!modal) {
        return;
    }


    modal.hidden = true;


    state.editingProductId =
        null;


    document.body.classList.remove(
        "modal-open"
    );


    hideProductFormError();

}


/* ======================================================
   CONDITIONAL UID FIELDS
   ====================================================== */

function updateConditionalFields() {

    const category =
        $("#product-category");

    const uidFields =
        $("#uid-fields");


    if (!category || !uidFields) {
        return;
    }


    uidFields.hidden =
        category.value !== "uid";


    const uidInput =
        $("#product-uid");

    const uidTypeInput =
        $("#product-uid-type");


    if (category.value === "uid") {

        if (uidInput) {
            uidInput.required = true;
        }

        if (uidTypeInput) {
            uidTypeInput.required = false;
        }

    } else {

        if (uidInput) {
            uidInput.required = false;
        }

        if (uidTypeInput) {
            uidTypeInput.required = false;
        }

    }

}


/* ======================================================
   PRODUCT FORM ERROR
   ====================================================== */

function showProductFormError(message) {

    const error =
        $("#product-form-error");


    if (!error) {

        showToast(
            message,
            "error"
        );

        return;

    }


    error.textContent =
        message;


    error.hidden =
        false;

}


function hideProductFormError() {

    const error =
        $("#product-form-error");


    if (error) {

        error.hidden =
            true;

    }

}


/* ======================================================
   OPEN DELETE MODAL
   ====================================================== */

function openDeleteModal(productId) {

    const product =
        state.products.find(
            item =>
                String(item.id) === String(productId)
        );


    if (!product) {

        showToast(
            "Produk tidak ditemukan.",
            "error"
        );

        return;

    }


    state.deletingProductId =
        product.id;


    const name =
        $("#delete-product-name");


    const category =
        $("#delete-product-category");


    if (name) {

        name.textContent =
            product.name || "Produk";

    }


    if (category) {

        category.textContent =
            getCategoryLabel(
                product.category
            );

    }


    const modal =
        $("#delete-modal");


    if (modal) {

        modal.hidden =
            false;

        document.body.classList.add(
            "modal-open"
        );

    }

}


/* ======================================================
   CLOSE DELETE MODAL
   ====================================================== */

function closeDeleteModal() {

    const modal =
        $("#delete-modal");


    if (modal) {

        modal.hidden =
            true;

    }


    state.deletingProductId =
        null;


    document.body.classList.remove(
        "modal-open"
    );

}


/* ======================================================
   CONFIRM DELETE
   ====================================================== */

async function handleConfirmDelete() {

    if (!state.deletingProductId) {

        return;

    }


    const button =
        $("#confirm-delete");


    if (button) {

        button.disabled =
            true;

        button.textContent =
            "Menghapus...";

    }


    await deleteProduct(
        state.deletingProductId
    );


    if (button) {

        button.disabled =
            false;

        button.textContent =
            "Ya, Hapus Produk";

    }

}


/* ======================================================
   FILTER PRODUCTS
   ====================================================== */

function getFilteredProducts(category) {

    let products =
        state.products.filter(
            product =>
                product.category === category
        );


    const searchInput =
        category === "uid"
            ? $("#uid-admin-search")
            : category === "accounts"
                ? $("#account-admin-search")
                : $("#script-admin-search");


    const statusFilter =
        category === "uid"
            ? $("#uid-status-filter")
            : category === "accounts"
                ? $("#account-status-filter")
                : $("#script-status-filter");


    const search =
        searchInput
            ? searchInput.value
                .trim()
                .toLowerCase()
            : "";


    const status =
        statusFilter
            ? statusFilter.value
            : "all";


    if (search) {

        products =
            products.filter(product => {

                const text = [

                    product.name,

                    product.uid,

                    product.uid_type,

                    product.description

                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();


                return text.includes(
                    search
                );

            });

    }


    if (status !== "all") {

        products =
            products.filter(
                product =>
                    product.status === status
            );

    }


    return products;

}


/* ======================================================
   RENDER PRODUCT CARD
   ====================================================== */

function renderProductCard(product) {

    const imageHTML =
        product.image

            ? `
                <div class="admin-product-image">
                    <img
                        src="${escapeHTML(product.image)}"
                        alt="${escapeHTML(product.name)}"
                        loading="lazy"
                    >
                </div>
            `

            : `
                <div class="admin-product-image admin-product-image-empty">
                    📦
                </div>
            `;


    const uidHTML =
        product.category === "uid"

            ? `
                <div class="product-meta">
                    <span>UID</span>
                    <strong>
                        ${escapeHTML(product.uid || "-")}
                    </strong>
                </div>

                <div class="product-meta">
                    <span>Jenis</span>
                    <strong>
                        ${escapeHTML(product.uid_type || "-")}
                    </strong>
                </div>
            `

            : "";


    return `

        <article
            class="admin-product-card"
            data-product-id="${escapeHTML(product.id)}"
        >

            ${imageHTML}


            <div class="admin-product-content">

                <div class="admin-product-top">

                    <span class="product-category-badge">
                        ${escapeHTML(
                            getCategoryLabel(
                                product.category
                            )
                        )}
                    </span>

                    <span class="product-status-badge status-${escapeHTML(product.status)}">
                        ${escapeHTML(
                            getStatusLabel(
                                product.status
                            )
                        )}
                    </span>

                </div>


                <h3>
                    ${escapeHTML(
                        product.name
                    )}
                </h3>


                ${uidHTML}


                <div class="product-meta">

                    <span>Harga</span>

                    <strong>
                        ${formatRupiah(
                            product.price
                        )}
                    </strong>

                </div>


                <p class="product-description">

                    ${escapeHTML(
                        product.description || "-"
                    )}

                </p>


                <div class="admin-product-actions">

                    <button
                        type="button"
                        class="secondary-button product-edit-button"
                        data-edit-product="${escapeHTML(product.id)}"
                    >
                        Edit
                    </button>


                    <button
                        type="button"
                        class="danger-button product-delete-button"
                        data-delete-product="${escapeHTML(product.id)}"
                    >
                        Hapus
                    </button>

                </div>

            </div>

        </article>

    `;

}


/* ======================================================
   RENDER PRODUCT LIST
   ====================================================== */

function renderProductList(category) {

    const listSelector = {

        uid: "#uid-admin-list",

        accounts: "#account-admin-list",

        scripts: "#script-admin-list"

    };


    const emptySelector = {

        uid: "#uid-admin-empty",

        accounts: "#account-admin-empty",

        scripts: "#script-admin-empty"

    };


    const list =
        $(listSelector[category]);


    const empty =
        $(emptySelector[category]);


    if (!list) {
        return;
    }


    const products =
        getFilteredProducts(
            category
        );


    if (products.length === 0) {

        list.innerHTML = "";


        if (empty) {

            empty.hidden =
                false;

        }


        return;

    }


    if (empty) {

        empty.hidden =
            true;

    }


    list.innerHTML =
        products
            .map(
                renderProductCard
            )
            .join("");

}


/* ======================================================
   RENDER RECENT PRODUCTS
   ====================================================== */

function renderRecentProducts() {

    const list =
        $("#recent-products-list");


    const empty =
        $("#recent-products-empty");


    if (!list) {
        return;
    }


    const recent =
        state.products
            .slice(0, 5);


    if (recent.length === 0) {

        list.innerHTML = "";


        if (empty) {

            empty.hidden =
                false;

        }


        return;

    }


    if (empty) {

        empty.hidden =
            true;

    }


    list.innerHTML =
        recent
            .map(product => `

                <article
                    class="recent-product-item"
                >

                    <div class="recent-product-icon">

                        ${
                            product.category === "uid"
                                ? "🆔"
                                : product.category === "accounts"
                                    ? "🎮"
                                    : "💻"
                        }

                    </div>


                    <div class="recent-product-info">

                        <strong>
                            ${escapeHTML(
                                product.name
                            )}
                        </strong>

                        <span>
                            ${escapeHTML(
                                getCategoryLabel(
                                    product.category
                                )
                            )}
                        </span>

                    </div>


                    <strong class="recent-product-price">

                        ${formatRupiah(
                            product.price
                        )}

                    </strong>

                </article>

            `)
            .join("");

}


/* ======================================================
   UPDATE STATISTICS
   ====================================================== */

function updateStatistics() {

    const totalUID =
        state.products.filter(
            product =>
                product.category === "uid"
        ).length;


    const totalAccounts =
        state.products.filter(
            product =>
                product.category === "accounts"
        ).length;


    const totalScripts =
        state.products.filter(
            product =>
                product.category === "scripts"
        ).length;


    const totalProducts =
        state.products.length;


    const values = {

        "#stat-total-uid":
            totalUID,

        "#stat-total-accounts":
            totalAccounts,

        "#stat-total-scripts":
            totalScripts,

        "#stat-total-products":
            totalProducts,

        "#sidebar-uid-count":
            totalUID,

        "#sidebar-account-count":
            totalAccounts,

        "#sidebar-script-count":
            totalScripts

    };


    Object.entries(values)
        .forEach(
            ([selector, value]) => {

                const element =
                    $(selector);


                if (element) {

                    element.textContent =
                        value;

                }

            }
        );

}


/* ======================================================
   RENDER ALL
   ====================================================== */

function renderAll() {

    updateStatistics();

    renderRecentProducts();

    renderProductList("uid");

    renderProductList("accounts");

    renderProductList("scripts");

}


/* ======================================================
   ROUTER
   ====================================================== */

function navigateTo(route) {

    const validRoutes = [

        "dashboard",

        "uid",

        "accounts",

        "scripts",

        "settings"

    ];


    if (
        !validRoutes.includes(route)
    ) {

        route =
            "dashboard";

    }


    state.currentRoute =
        route;


    $all(
        "[data-admin-page]"
    )
        .forEach(
            section => {

                const active =
                    section.dataset.adminPage === route;


                section.hidden =
                    !active;


                section.classList.toggle(
                    "active",
                    active
                );

            }
        );


    $all(
        "[data-admin-route]"
    )
        .forEach(
            link => {

                link.classList.toggle(
                    "active",
                    link.dataset.adminRoute === route
                );

            }
        );


    const breadcrumb =
        $("#breadcrumb-current");


    if (breadcrumb) {

        const labels = {

            dashboard: "Dashboard",

            uid: "UID Free Fire",

            accounts: "Akun Free Fire",

            scripts: "Script Generator",

            settings: "Pengaturan"

        };


        breadcrumb.textContent =
            labels[route] ||
            "Dashboard";

    }


    if (
        window.innerWidth <= 900
    ) {

        closeSidebar();

    }

}


/* ======================================================
   SIDEBAR
   ====================================================== */

function openSidebar() {

    const sidebar =
        $("#admin-sidebar");

    const overlay =
        $("#sidebar-overlay");

    const toggle =
        $("#sidebar-toggle");


    if (sidebar) {

        sidebar.classList.add(
            "sidebar-open"
        );

    }


    if (overlay) {

        overlay.hidden =
            false;

    }


    if (toggle) {

        toggle.setAttribute(
            "aria-expanded",
            "true"
        );

    }

}


function closeSidebar() {

    const sidebar =
        $("#admin-sidebar");

    const overlay =
        $("#sidebar-overlay");

    const toggle =
        $("#sidebar-toggle");


    if (sidebar) {

        sidebar.classList.remove(
            "sidebar-open"
        );

    }


    if (overlay) {

        overlay.hidden =
            true;

    }


    if (toggle) {

        toggle.setAttribute(
            "aria-expanded",
            "false"
        );

    }

}


/* ======================================================
   LOGIN
   ====================================================== */

function isAdminLoggedIn() {

    return (
        localStorage.getItem(
            "alipstr_admin_logged_in"
        ) === "true"
    );

}


function setAdminLoggedIn(value) {

    if (value) {

        localStorage.setItem(
            "alipstr_admin_logged_in",
            "true"
        );

    } else {

        localStorage.removeItem(
            "alipstr_admin_logged_in"
        );

    }

}


/* ======================================================
   SHOW LOGIN
   ====================================================== */

function showLoginPage() {

    const loginPage =
        $("#login-page");

    const dashboard =
        $("#dashboard-page");


    if (loginPage) {

        loginPage.hidden =
            false;

    }


    if (dashboard) {

        dashboard.hidden =
            true;

    }


    state.isLoggedIn =
        false;

}


/* ======================================================
   SHOW DASHBOARD
   ====================================================== */

async function showDashboard() {

    const loginPage =
        $("#login-page");

    const dashboard =
        $("#dashboard-page");


    if (loginPage) {

        loginPage.hidden =
            true;

    }


    if (dashboard) {

        dashboard.hidden =
            false;

    }


    state.isLoggedIn =
        true;


    navigateTo(
        window.location.hash
            ? window.location.hash.substring(1)
            : "dashboard"
    );


    await loadProducts();

}


/* ======================================================
   LOGIN SUBMIT
   ====================================================== */

function handleLogin(event) {

    event.preventDefault();


    const username =
        $("#admin-username");


    const password =
        $("#admin-password");


    const error =
        $("#login-error");


    const submit =
        $("#login-submit");


    if (!username || !password) {
        return;
    }


    const usernameValue =
        username.value.trim();


    const passwordValue =
        password.value;


    if (submit) {

        submit.disabled =
            true;

    }


    if (
        usernameValue === ADMIN_USERNAME &&
        passwordValue === ADMIN_PASSWORD
    ) {

        setAdminLoggedIn(
            true
        );


        if (error) {

            error.hidden =
                true;

        }


        showToast(
            "Login admin berhasil.",
            "success"
        );


        showDashboard();


    } else {

        if (error) {

            error.textContent =
                "Username atau password tidak valid.";

            error.hidden =
                false;

        }


        if (password) {

            password.value =
                "";

        }


        if (submit) {

            submit.disabled =
                false;

        }

    }

}


/* ======================================================
   LOGOUT
   ====================================================== */

function logout() {

    setAdminLoggedIn(
        false
    );


    showLoginPage();


    window.location.hash =
        "dashboard";


    showToast(
        "Kamu telah keluar dari Admin Panel.",
        "success"
    );

}


/* ======================================================
   TOGGLE PASSWORD
   ====================================================== */

function togglePassword() {

    const password =
        $("#admin-password");


    const button =
        $("#toggle-password");


    if (!password) {
        return;
    }


    const isPassword =
        password.type === "password";


    password.type =
        isPassword
            ? "text"
            : "password";


    if (button) {

        button.setAttribute(
            "aria-pressed",
            String(isPassword)
        );

        button.textContent =
            isPassword
                ? "🙈"
                : "👁";

    }

}


/* ======================================================
   CURRENT DATE
   ====================================================== */

function updateCurrentDate() {

    const element =
        $("#current-date");


    if (!element) {
        return;
    }


    element.textContent =
        new Intl.DateTimeFormat(
            "id-ID",
            {
                dateStyle: "full"
            }
        ).format(
            new Date()
        );

}


/* ======================================================
   EVENT DELEGATION
   ====================================================== */

function handleDocumentClick(event) {

    const routeLink =
        event.target.closest(
            "[data-admin-route]"
        );


    if (routeLink) {

        const route =
            routeLink.dataset.adminRoute;


        if (route) {

            event.preventDefault();


            window.location.hash =
                route;

        }

    }


    const addButton =
        event.target.closest(
            "[data-add-category]"
        );


    if (addButton) {

        openAddProductModal(
            addButton.dataset.addCategory
        );

        return;

    }


    const modalAddButton =
        event.target.closest(
            "[data-open-product-modal]"
        );


    if (modalAddButton) {

        openAddProductModal(
            modalAddButton.dataset.openProductModal
        );

        return;

    }


    const editButton =
        event.target.closest(
            "[data-edit-product]"
        );


    if (editButton) {

        openEditProductModal(
            editButton.dataset.editProduct
        );

        return;

    }


    const deleteButton =
        event.target.closest(
            "[data-delete-product]"
        );


    if (deleteButton) {

        openDeleteModal(
            deleteButton.dataset.deleteProduct
        );

        return;

    }


    if (
        event.target.closest(
            "[data-close-modal]"
        )
    ) {

        closeProductModal();

        return;

    }


    if (
        event.target.closest(
            "[data-close-delete-modal]"
        )
    ) {

        closeDeleteModal();

        return;

    }


    if (
        event.target.closest(
            "[data-close-system-modal]"
        )
    ) {

        closeSystemModal();

        return;

    }

}


/* ======================================================
   HASH ROUTING
   ====================================================== */

function handleHashChange() {

    if (!state.isLoggedIn) {
        return;
    }


    const route =
        window.location.hash
            ? window.location.hash.substring(1)
            : "dashboard";


    navigateTo(
        route
    );

}


/* ======================================================
   SEARCH / FILTER EVENT
   ====================================================== */

function setupSearchAndFilter() {

    const inputs = [

        "#uid-admin-search",

        "#uid-status-filter",

        "#account-admin-search",

        "#account-status-filter",

        "#script-admin-search",

        "#script-status-filter"

    ];


    inputs.forEach(
        selector => {

            const element =
                $(selector);


            if (!element) {
                return;
            }


            element.addEventListener(
                "input",
                () => {

                    renderProductList(
                        "uid"
                    );

                    renderProductList(
                        "accounts"
                    );

                    renderProductList(
                        "scripts"
                    );

                }
            );


            element.addEventListener(
                "change",
                () => {

                    renderProductList(
                        "uid"
                    );

                    renderProductList(
                        "accounts"
                    );

                    renderProductList(
                        "scripts"
                    );

                }
            );

        }
    );

}


/* ======================================================
   MODAL KEYBOARD
   ====================================================== */

function handleKeyboard(event) {

    if (
        event.key === "Escape"
    ) {

        closeProductModal();

        closeDeleteModal();

        closeSystemModal();

        closeSidebar();

    }

}


/* ======================================================
   LOADING SCREEN
   ====================================================== */

function hideLoadingScreen() {

    const loading =
        $("#loading-screen");

    const app =
        $("#admin-app");


    if (loading) {

        loading.classList.add(
            "loading-hidden"
        );

        setTimeout(
            () => {

                loading.hidden =
                    true;

            },
            500
        );

    }


    if (app) {

        app.hidden =
            false;

    }

}


/* ======================================================
   EVENT LISTENERS
   ====================================================== */

function setupEventListeners() {


    /* Login */

    const loginForm =
        $("#admin-login-form");


    if (loginForm) {

        loginForm.addEventListener(
            "submit",
            handleLogin
        );

    }


    /* Password */

    const passwordToggle =
        $("#toggle-password");


    if (passwordToggle) {

        passwordToggle.addEventListener(
            "click",
            togglePassword
        );

    }


    /* Logout */

    const logoutButton =
        $("#logout-button");


    if (logoutButton) {

        logoutButton.addEventListener(
            "click",
            logout
        );

    }


    /* Product Form */

    const productForm =
        $("#product-form");


    if (productForm) {

        productForm.addEventListener(
            "submit",
            handleProductSubmit
        );

    }


    /* Product Category */

    const category =
        $("#product-category");


    if (category) {

        category.addEventListener(
            "change",
            updateConditionalFields
        );

    }


    /* Delete */

    const confirmDelete =
        $("#confirm-delete");


    if (confirmDelete) {

        confirmDelete.addEventListener(
            "click",
            handleConfirmDelete
        );

    }


    /* Sidebar */

    const sidebarToggle =
        $("#sidebar-toggle");


    if (sidebarToggle) {

        sidebarToggle.addEventListener(
            "click",
            openSidebar
        );

    }


    const sidebarClose =
        $("#sidebar-close");


    if (sidebarClose) {

        sidebarClose.addEventListener(
            "click",
            closeSidebar
        );

    }


    const sidebarOverlay =
        $("#sidebar-overlay");


    if (sidebarOverlay) {

        sidebarOverlay.addEventListener(
            "click",
            closeSidebar
        );

    }


    /* Document */

    document.addEventListener(
        "click",
        handleDocumentClick
    );


    document.addEventListener(
        "keydown",
        handleKeyboard
    );


    /* Hash */

    window.addEventListener(
        "hashchange",
        handleHashChange
    );


    /* Search */

    setupSearchAndFilter();

}


/* ======================================================
   INITIALIZE APPLICATION
   ====================================================== */

async function initializeApp() {

    if (state.initialized) {
        return;
    }


    state.initialized =
        true;


    hideLoadingScreen();

    updateCurrentDate();

    setupEventListeners();

    initializeSupabase();


    if (
        isAdminLoggedIn()
    ) {

        await showDashboard();

    } else {

        showLoginPage();

    }

}


/* ======================================================
   START APPLICATION
   ====================================================== */

if (
    document.readyState === "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initializeApp
    );

} else {

    initializeApp();

}