
const STARTING_CAPITAL = 50000;

let business = JSON.parse(localStorage.getItem("venturelyBusiness")) || null;

function saveGame() {
    localStorage.setItem("venturelyBusiness", JSON.stringify(business));
}

function money(amount) {
    return "£" + Number(amount).toLocaleString("en-GB", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function setPage(content) {
    document.querySelector(".main-content").innerHTML = content;
}

function createHeader(eyebrow, title) {
    return `
        <header class="topbar">
            <div>
                <p class="eyebrow">${eyebrow}</p>
                <h1>${title}</h1>
            </div>
            <div class="profile">
                <div class="avatar">J</div>
                <span>My Account</span>
            </div>
        </header>
    `;
}

// DASHBOARD

function showDashboard() {
    if (!business) {
        location.reload();
        return;
    }

    const productCount = business.products.length;

    const totalValue = business.products.reduce(
        (total, product) => total + product.developmentCost,
        0
    );

    setPage(`
        ${createHeader("BUSINESS MANAGEMENT", "Dashboard")}

        <section class="welcome">
            <div>
                <p class="eyebrow">YOUR COMPANY</p>
                <h2>${business.name}</h2>
                <p>${business.description}</p>
                <button id="newProductButton">Develop a product ↗</button>
            </div>
            <div class="welcome-graphic">
                <div class="graphic-circle"></div>
                <div class="graphic-card">
                    <span>YOUR COMPANY</span>
                    <strong>${productCount.toString().padStart(2, "0")}</strong>
                    <small>PRODUCTS DEVELOPED</small>
                </div>
            </div>
        </section>

        <section class="stats">
            <div class="stat-card">
                <span>AVAILABLE CAPITAL</span>
                <h3>${money(business.money)}</h3>
                <small>Remaining funds</small>
            </div>
            <div class="stat-card">
                <span>COMPANY VALUE</span>
                <h3>${money(business.money + totalValue)}</h3>
                <small>Estimated value</small>
            </div>
            <div class="stat-card">
                <span>PRODUCTS</span>
                <h3>${productCount}</h3>
                <small>Products developed</small>
            </div>
            <div class="stat-card">
                <span>REPUTATION</span>
                <h3>${business.reputation} / 100</h3>
                <small>Company reputation</small>
            </div>
        </section>

        <section class="lower-section">
            <div class="section-heading">
                <p class="eyebrow">YOUR COMPANY</p>
                <h2>Business overview</h2>
            </div>

            <div class="journey-grid">
                <div class="journey-card">
                    <span class="number">INDUSTRY</span>
                    <h3>${business.industry}</h3>
                    <p>Your chosen business sector.</p>
                </div>
                <div class="journey-card">
                    <span class="number">PRODUCTS</span>
                    <h3>${productCount} developed</h3>
                    <p>Manage your product range.</p>
                </div>
                <div class="journey-card">
                    <span class="number">NEXT STEP</span>
                    <h3>Grow your company</h3>
                    <p>Develop new products and expand.</p>
                </div>
            </div>

            <div class="product-list">
                <h2>Your products</h2>
                ${productCount === 0
                    ? "<p>You haven't developed any products yet.</p>"
                    : business.products.map(product => `
                        <div class="product-row">
                            <div>
                                <strong>${product.name}</strong>
                                <small>${product.category}</small>
                            </div>
                            <div>
                                <strong>${money(product.price)}</strong>
                                <small>Development cost: ${money(product.developmentCost)}</small>
                            </div>
                        </div>
                    `).join("")
                }
            </div>
        </section>
    `);

    document.getElementById("newProductButton").addEventListener("click", showProductSetup);
}

// COMPANY CREATION

function showBusinessSetup() {
    setPage(`
        ${createHeader("NEW VENTURE", "Create your business")}

        <section class="setup-panel">
            <p class="eyebrow">STEP 01 / COMPANY DETAILS</p>
            <h2>Let's build your company.</h2>
            <p class="setup-description">
                Give your company an identity and decide what it will do.
            </p>

            <label>Company name</label>
            <input id="companyName" placeholder="e.g. Nova Technologies">

            <label>Choose your industry</label>
            <select id="industry">
                <option value="">Select an industry</option>
                <option>Technology</option>
                <option>Fashion & Clothing</option>
                <option>Food & Drink</option>
                <option>Automotive</option>
                <option>Entertainment</option>
                <option>Health & Fitness</option>
                <option>Retail</option>
                <option>Other Services</option>
            </select>

            <label>What will your company do?</label>
            <textarea id="description" placeholder="Describe your business idea..."></textarea>

            <button id="continueButton">Continue ↗</button>
            <p id="errorMessage"></p>
        </section>
    `);

    document.getElementById("continueButton").addEventListener("click", () => {
        const name = document.getElementById("companyName").value.trim();
        const industry = document.getElementById("industry").value;
        const description = document.getElementById("description").value.trim();

        if (!name || !industry || !description) {
            document.getElementById("errorMessage").textContent =
                "Please complete all fields.";
            return;
        }

        business = {
            name,
            industry,
            description,
            money: STARTING_CAPITAL,
            products: [],
            reputation: 0
        };

        saveGame();
        showProductSetup();
    });
}

// PRODUCT DEVELOPMENT

function showProductSetup() {
    setPage(`
        ${createHeader("PRODUCT DEVELOPMENT", "Create your product")}

        <section class="setup-panel">
            <p class="eyebrow">STEP 02 / PRODUCT DESIGN</p>
            <h2>What are you creating?</h2>
            <p class="setup-description">
                Develop something that customers will want to buy.
            </p>

            <label>Product name</label>
            <input id="productName" placeholder="e.g. Nova One">

            <label>Product category</label>
            <select id="productCategory">
                <option value="">Choose a category</option>
                <option>Electronics</option>
                <option>Clothing</option>
                <option>Food & Drink</option>
                <option>Software</option>
                <option>Accessories</option>
                <option>Services</option>
                <option>Other</option>
            </select>

            <label>Product description</label>
            <textarea id="productDescription" placeholder="What does your product do?"></textarea>

            <label>Development budget</label>
            <input id="developmentCost" type="number" min="100" max="${business.money}" value="5000">

            <label>Selling price</label>
            <input id="sellingPrice" type="number" min="1" value="99">

            <button id="launchButton">Launch product ↗</button>
            <button class="back-button" id="dashboardButton">Back to dashboard</button>

            <p id="errorMessage"></p>
        </section>
    `);

    document.getElementById("launchButton").addEventListener("click", launchProduct);
    document.getElementById("dashboardButton").addEventListener("click", showDashboard);
}

// LAUNCH PRODUCT

function launchProduct() {
    const name = document.getElementById("productName").value.trim();
    const category = document.getElementById("productCategory").value;
    const description = document.getElementById("productDescription").value.trim();
    const developmentCost = Number(document.getElementById("developmentCost").value);
    const price = Number(document.getElementById("sellingPrice").value);

    const error = document.getElementById("errorMessage");

    if (!name || !category || !description) {
        error.textContent = "Please complete all product details.";
        return;
    }

    if (!Number.isFinite(developmentCost) ||
        developmentCost < 100 ||
        developmentCost > business.money) {
        error.textContent = "Your development budget must be between £100 and your available capital.";
        return;
    }

    if (!Number.isFinite(price) || price <= 0) {
        error.textContent = "Please enter a valid selling price.";
        return;
    }

    business.money -= developmentCost;

    business.products.push({
        name,
        category,
        description,
        developmentCost,
        price
    });

    business.reputation = Math.min(100, business.reputation + 5);

    saveGame();

    setPage(`
        ${createHeader("PRODUCT LAUNCHED", "Congratulations!")}

        <section class="setup-panel">
            <p class="eyebrow">YOUR PRODUCT IS LIVE</p>
            <h2>${name}</h2>
            <p class="setup-description">
                Your first product has officially been launched under ${business.name}.
            </p>

            <div class="launch-details">
                <p><strong>Category:</strong> ${category}</p>
                <p><strong>Selling price:</strong> ${money(price)}</p>
                <p><strong>Development cost:</strong> ${money(developmentCost)}</p>
                <p><strong>Remaining capital:</strong> ${money(business.money)}</p>
            </div>

            <button id="dashboardButton">Return to dashboard ↗</button>
        </section>
    `);

    document.getElementById("dashboardButton").addEventListener("click", showDashboard);
}

// STARTUP

if (business) {
    showDashboard();
} else {
    const startButton = document.getElementById("startButton");

    if (startButton) {
        startButton.addEventListener("click", showBusinessSetup);
    }
}
