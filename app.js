//import config from './data/data-minified.json' with {type: 'json'}

document.addEventListener('DOMContentLoaded', () => {
    const API_URL = "https://dummyjson.com/products?limit=100"; //"./data/data-minifed.json";
    let products = [];
    let currentView = "home";
    let cart = retrieveCart();
    updateCartCount();
    const filters = {
        name: "",
        categories: new Set(),
        minRating: 0,
        minPrice: null,
        maxPrice: null
    };
    function retrieveCart() {
        //Grabs the cart from localstorage or returns an empty cart if it doesnt exist.
        return JSON.parse(localStorage.getItem('cart')) || [];
    }

    function updateCartStorage() {
        // Save the current cart array to localStorage
        localStorage.setItem("cart", JSON.stringify(cart));
    }

    function removeCartStorage() {
        // Clear the saved cart data from localStorage
        localStorage.removeItem("cart");
    }
    const SHIPPING_RATES = {
        Standard: { Canada: 10, "United States": 15, International: 20 },
        Express:  { Canada: 25, "United States": 25, International: 30 },
        Priority: { Canada: 35, "United States": 50, International: 50 }
    };

    function setView(newView){
        //Swaps visible article by toggling the hidden class
        if (!newView || newView === currentView){
            return;
        } 
        const previous = document.querySelector(`#${currentView}`);
        const next = document.querySelector(`#${newView}`);
        if(previous && next){
            previous.classList.add("hidden");
            next.classList.remove("hidden");
            currentView = newView;
        }
    }
    function updateCartCount(){
        // Updates the cart badge with the quantity of items
        let total = 0;
        cart.forEach((i) => {
            total +=i.quantity;
        }); 
        document.querySelector("#cartCount").textContent = total;
    }
    function updateCartSummary() {
        // Calculates rates shipping, tax totals, and updates the summary for the cart
        const shipMethod = document.querySelector("#shippingMethod").value;
        const country = document.querySelector("#shippingCountry").value;

        let merchandise = 0;
        cart.forEach(item => {
            merchandise += item.product.price * item.quantity;
        });
        const shipping = (cart.length === 0 || merchandise > 500) ? 0 : SHIPPING_RATES[shipMethod][country];
        const tax = country === "Canada" ? merchandise * 0.05 : 0;
        const total = merchandise + shipping + tax;
        document.querySelector("#summaryMerchandise").textContent = `$${merchandise.toFixed(2)}`;
        document.querySelector("#summaryShipping").textContent = `$${shipping.toFixed(2)}`;
        document.querySelector("#summaryTax").textContent = `$${tax.toFixed(2)}`;
        document.querySelector("#summaryTotal").textContent = `$${total.toFixed(2)}`;
    }
    let toastTimer;
    function showToast(message) {
        //Function that handles displaying a temporary notification message in the bottom right corner
        const toast = document.querySelector("#toast");
        toast.textContent = message;
        toast.classList.remove("hidden");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.add("hidden"), 2500);
    }

    document.querySelector("#closeImageModal").addEventListener("click", () => {
        document.querySelector("#imageModal").close();
    });
    function addToCart(product, qty = 1) {
        //Adds your item to the cart, defaults value to 1, saves it all to localstorage
        const existing = cart.find(item => item.product.id === product.id);
        if (existing) {
            existing.quantity += qty;
        } else {
            cart.push({ product, quantity: qty });
        }
        updateCartCount();
        updateCartStorage();
        showToast(`Added ${qty} × ${product.title} to cart`);
    }

    function renderCategories(itemList){
        //Builds the clickable category cards from all unique product categories
        // in the product array
        const grid = document.querySelector("#categoryGrid");
        grid.innerHTML = "";
        const categorySet = new Set(itemList.map(item => item.category));
        categorySet.forEach(category => {
            const sampleProduct = itemList.find(item => item.category === category);

            const card = document.createElement("div");
            card.addEventListener("click", () => {
                clearAllFilters();
                filters.categories.add(category);
                syncInputs();
                applyFiltersAndSort();
                setView("browse");
            });
            card.className = "bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col items-center hover:shadow-md transition cursor-pointer";

            const img = document.createElement("img");
            if(sampleProduct){
                img.src = sampleProduct.thumbnail;
            }else{
                img.src = "";
            }
            img.alt = category;
            img.className = "w-full h-40 object-contain mb-3";

            const title = document.createElement("h2");
            title.textContent = category;
            title.className = "text-lg font-semibold capitalize text-slate-800";

            card.appendChild(img);
            card.appendChild(title);
            grid.appendChild(card);
        });
    }
    function applyFiltersAndSort() {
        // Filter products by given active criteria, sorts it and displays it in browse
        let result = products.filter(item => {
            if (filters.name && !item.title.toLowerCase().includes(filters.name.toLowerCase())) {
                return false;
            }
            if (filters.categories.size > 0 && !filters.categories.has(item.category)) {
                return false;
            }
            if (filters.minRating > 0 && item.rating < filters.minRating) {
                return false;
            }
            if (filters.minPrice !== null && item.price < filters.minPrice) {
                return false;
            }
            if (filters.maxPrice !== null && item.price > filters.maxPrice) {
                return false;
            }
            return true;
        });


        const sortBy = document.querySelector("#sortedSelection").value;
        result.sort((a, b) => {
            if (sortBy === "price") return a.price - b.price;
            if (sortBy === "category") return a.category.localeCompare(b.category);
            return a.title.localeCompare(b.title);
        });

        renderActiveFilters();
        renderBrowse(result);
    }
    function renderActiveFilters() {
        // Renders the little pill buttons for every active filter (so you can disable them)
        const container = document.querySelector("#activeFilters");
        container.innerHTML = "";

        function addLabel(labelText, onRemove) {
            const label = document.createElement("button");
            label.type = "button";
            label.textContent = `${labelText} ✕`;
            label.className = "bg-sky-100 text-sky-800 px-2.5 py-1 rounded-full text-xs font-medium hover:bg-sky-200 cursor-pointer capitalize";
            label.addEventListener("click", () => {
                onRemove();
                syncInputs();
                applyFiltersAndSort();
            });
            container.appendChild(label);
        }

        if (filters.name) {
            addLabel(`Name: ${filters.name}`, () => { filters.name = ""; });
        }
        filters.categories.forEach(cat => {
            addLabel(cat, () => { filters.categories.delete(cat); });
        });
        if (filters.minRating > 0) {
            addLabel(`${filters.minRating}★ & up`, () => { filters.minRating = 0; });
        }
        if (filters.minPrice !== null) {
            addLabel(`Over $${filters.minPrice}`, () => { filters.minPrice = null; });
        }
        if (filters.maxPrice !== null) {
            addLabel(`Under $${filters.maxPrice}`, () => { filters.maxPrice = null; });
        }

        if (container.children.length === 0) {
            const none = document.createElement("span");
            none.textContent = "Showing all products";
            none.className = "text-slate-400 text-xs";
            container.appendChild(none);
        }
    }
    const viewButtons = document.querySelectorAll("[data-view]");
    for (let btn of viewButtons) {
        btn.addEventListener("click", (e) => {
            const view = e.currentTarget.dataset.view;
            setView(view);
            if (view === "browse") {
                applyFiltersAndSort();
            } else if (view === "cart") {
                renderCart();
            }
        });
    }
    document.querySelector("#checkoutBtn").addEventListener("click", () => {
        if (cart.length === 0) return;
        cart.length = 0;
        updateCartCount();
        renderCart();
        removeCartStorage();
        showToast("Order placed! Thank you for shopping.");
        setView("home");
    });
    document.querySelector("#aboutBtn").addEventListener("click", () => {
        document.querySelector("#aboutModal").showModal();
    });
    document.querySelector("#footerAboutBtn").addEventListener("click", () => {
        document.querySelector("#aboutModal").showModal();
    });
    document.querySelector("#closeAboutModal").addEventListener("click", () => {
        document.querySelector("#aboutModal").close();
    });
    function syncInputs() {
        //Helps update sidebar filter inputs to match the state of the filters
        const nameEl = document.querySelector("#filterName");
        const ratingEl = document.querySelector("#filterRating");
        const minEl = document.querySelector("#filterPriceMin");
        const maxEl = document.querySelector("#filterPriceMax");

        if (nameEl) nameEl.value = filters.name;
        if (ratingEl) ratingEl.value = String(filters.minRating);
        if (minEl) minEl.value = filters.minPrice !== null ? filters.minPrice : "";
        if (maxEl) maxEl.value = filters.maxPrice !== null ? filters.maxPrice : "";
        document.querySelectorAll(".category-checkbox").forEach(cb => {
            cb.checked = filters.categories.has(cb.value);
        });
    }

    function clearAllFilters() {
        // Function to quickly wipe all active filters to default
        filters.name = "";
        filters.categories.clear();
        filters.minRating = 0;
        filters.minPrice = null;
        filters.maxPrice = null;
        syncInputs();
        applyFiltersAndSort();
    }


    document.querySelector("#sortedSelection").addEventListener("change", applyFiltersAndSort);
    function createAccordion(titleText, startOpen = false) {
        // Creates a collapsible accordion section for elements like the filter sidebar
        const article = document.createElement("article");
        article.className = "border-b border-slate-200 pb-3";

        const headerBtn = document.createElement("button");
        headerBtn.type = "button";
        headerBtn.textContent = titleText;
        headerBtn.className = "w-full text-left font-semibold text-slate-800 flex justify-between items-center cursor-pointer";

        const body = document.createElement("div");
        body.className = startOpen ? "mt-2 space-y-1.5" : "mt-2 space-y-1.5 hidden";

        headerBtn.addEventListener("click", () => {
            body.classList.toggle("hidden");
        });

        article.appendChild(headerBtn);
        article.appendChild(body);
        return { article, body };
    }
    function buildFilterSidebar(itemList) {
    // Builds the name, category, rating, and price filter controls in the sidebar
        const controls = document.querySelector("#filterControls");
        controls.innerHTML = "";

        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.textContent = "Clear All Filters";
        clearBtn.className = "text-xs text-sky-600 hover:underline cursor-pointer mb-2";
        clearBtn.addEventListener("click", clearAllFilters);
        controls.appendChild(clearBtn);

        const nameAcc = createAccordion("Product Name", true);
        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.id = "filterName";
        nameInput.placeholder = "Search name...";
        nameInput.className = "w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm";
        nameInput.addEventListener("input", () => {
            filters.name = nameInput.value.trim();
            applyFiltersAndSort();
        });
        nameAcc.body.appendChild(nameInput);
        controls.appendChild(nameAcc.article);

        const catAcc = createAccordion("Category", true);
        const categorySet = new Set(itemList.map(item => item.category));
        categorySet.forEach(category => {
            const label = document.createElement("label");
            label.className = "flex items-center gap-2 cursor-pointer capitalize text-sm";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = category;
            checkbox.className = "category-checkbox cursor-pointer";
            checkbox.addEventListener("change", () => {
                if (checkbox.checked) {
                    filters.categories.add(category);
                } else {
                    filters.categories.delete(category);
                }
                applyFiltersAndSort();
            });

            const span = document.createElement("span");
            span.textContent = category;

            label.appendChild(checkbox);
            label.appendChild(span);
            catAcc.body.appendChild(label);
        });
        controls.appendChild(catAcc.article);

        const ratingAcc = createAccordion("Rating", false);
        const ratingSelect = document.createElement("select");
        ratingSelect.id = "filterRating";
        ratingSelect.className = "w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm";

        const ratingOptions = [
            { value: "0", text: "Any Rating" },
            { value: "4", text: "4★ & up" },
            { value: "3", text: "3★ & up" },
            { value: "2", text: "2★ & up" },
            { value: "1", text: "1★ & up" }
        ];
        ratingOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            ratingSelect.appendChild(option);
        });
        ratingSelect.addEventListener("change", () => {
            filters.minRating = Number(ratingSelect.value);
            applyFiltersAndSort();
        });
        ratingAcc.body.appendChild(ratingSelect);
        controls.appendChild(ratingAcc.article);

        const priceAcc = createAccordion("Price", false);
        const priceRow = document.createElement("div");
        priceRow.className = "flex items-center gap-2";

        const minInput = document.createElement("input");
        minInput.type = "number";
        minInput.id = "filterPriceMin";
        minInput.placeholder = "Over $";
        minInput.min = "0";
        minInput.className = "w-1/2 border border-slate-300 rounded-lg px-2 py-1.5 text-sm";
        minInput.addEventListener("input", () => {
            filters.minPrice = minInput.value === "" ? null : Number(minInput.value);
            applyFiltersAndSort();
        });

        const maxInput = document.createElement("input");
        maxInput.type = "number";
        maxInput.id = "filterPriceMax";
        maxInput.placeholder = "Under $";
        maxInput.min = "0";
        maxInput.className = "w-1/2 border border-slate-300 rounded-lg px-2 py-1.5 text-sm";
        maxInput.addEventListener("input", () => {
            filters.maxPrice = maxInput.value === "" ? null : Number(maxInput.value);
            applyFiltersAndSort();
        });

        priceRow.appendChild(minInput);
        priceRow.appendChild(maxInput);
        priceAcc.body.appendChild(priceRow);
        controls.appendChild(priceAcc.article);
    }

    function renderBrowse(itemList) {
        // Builds the product cards for the Browse view from the currently filtered list
        const grid = document.querySelector("#productGrid");
        grid.innerHTML = "";

        if (itemList.length === 0) {
            const msg = document.createElement("p");
            msg.textContent = "No matching products found.";
            msg.className = "text-slate-500 col-span-full text-center py-8";
            grid.appendChild(msg);
            return;
        }

        for (const item of itemList) {

            const card = document.createElement("div");
            card.addEventListener("click", () => {
                renderSingleProduct(item);
                setView("product");
            });

            card.className = "bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between hover:shadow-md transition cursor-pointer";

            const img = document.createElement("img");
            img.src = item.thumbnail;
            img.alt = item.title;
            img.className = "w-full h-44 object-contain mb-3";

            const title = document.createElement("h3");
            title.textContent = item.title;
            title.className = "font-semibold text-slate-800 mb-2";

            const footer = document.createElement("div");
            footer.className = "flex items-center justify-between mt-auto pt-2";

            const price = document.createElement("span");
            price.textContent = `$${item.price.toFixed(2)}`;
            price.className = "font-bold text-slate-900";

            const addBtn = document.createElement("button");

            addBtn.type = "button";
            addBtn.textContent = "+";
            addBtn.className = "bg-sky-600 hover:bg-sky-500 text-white font-bold w-8 h-8 rounded-lg cursor-pointer";
            addBtn.addEventListener("click", (e) => {
                e.stopPropagation(); 
                addToCart(item, 1);
            });
            footer.appendChild(price);
            footer.appendChild(addBtn);

            card.appendChild(img);
            card.appendChild(title);
            card.appendChild(footer);
            grid.appendChild(card);
        }
    }
    function formatStars(rating) {
        //Function that formats stars on a products page
        // For aesthetic reasons, of course.
        const full = Math.round(rating);
        return "★".repeat(full) + "☆".repeat(5 - full);
    }

    function renderSingleProduct(product) {
        // Function that populates a single product view with all of its pieces
        // (breadcrumb navigation, image gallery, specs, review)
        const crumb = document.querySelector("#productBreadcrumb");
        crumb.innerHTML = "";
        const homeLink = document.createElement("button");
        homeLink.type = "button";
        homeLink.textContent = "Home";
        homeLink.className = "hover:text-sky-600 cursor-pointer";
        homeLink.addEventListener("click", () => setView("home"));

        const catLink = document.createElement("button");
        catLink.type = "button";
        catLink.textContent = product.category;
        catLink.className = "capitalize hover:text-sky-600 cursor-pointer";
        catLink.addEventListener("click", () => {
            clearAllFilters();
            filters.categories.add(product.category);
            syncInputs();
            applyFiltersAndSort();
            setView("browse");
        });

        const current = document.createElement("span");
        current.textContent = product.title;
        current.className = "text-slate-800 font-medium";
        crumb.append(homeLink, " / ", catLink, " / ", current);
        const detail = document.querySelector("#productDetail");
        detail.innerHTML = "";
        const imgCol = document.createElement("div");
        imgCol.className = "flex flex-col items-center gap-4";
        const mainImg = document.createElement("img");
        mainImg.src = (product.images && product.images[0]) || product.thumbnail;
        mainImg.alt = product.title;
        mainImg.className = "w-full h-80 object-contain cursor-zoom-in rounded-lg bg-slate-50 p-2";
        mainImg.addEventListener("click", () => {
            const modalImg = document.querySelector("#modalFullImg");
            modalImg.src = mainImg.src;
            modalImg.alt = product.title;
            document.querySelector("#imageModal").showModal();
        });
        imgCol.appendChild(mainImg);
        if (product.images && product.images.length > 1) {
            const thumbRow = document.createElement("div");
            thumbRow.className = "flex gap-2 flex-wrap justify-center";
            product.images.forEach(src => {
                const thumb = document.createElement("img");
                thumb.src = src;
                thumb.alt = product.title;
                thumb.className = "w-16 h-16 object-contain border border-slate-200 rounded-lg p-1 cursor-pointer hover:border-sky-500";
                thumb.addEventListener("click", () => { mainImg.src = src; });
                thumbRow.appendChild(thumb);
            });
            imgCol.appendChild(thumbRow);
        }
        const infoCol = document.createElement("div");
        infoCol.className = "flex flex-col gap-3";
        const title = document.createElement("h1");
        title.textContent = product.title;
        title.className = "text-3xl font-bold text-slate-900";
        const ratingRow = document.createElement("div");
        ratingRow.className = "flex flex-wrap items-center gap-3 text-sm";

        const stars = document.createElement("span");
        stars.textContent = `${formatStars(product.rating)} (${product.rating.toFixed(1)})`;
        stars.className = "text-amber-500 font-semibold";

        const sku = document.createElement("span");
        sku.textContent = `SKU: ${product.sku}`;
        sku.className = "text-slate-500";

        const stockBadge = document.createElement("span");
        stockBadge.textContent = product.availabilityStatus || (product.stock > 0 ? "In Stock" : "Out of Stock");
        stockBadge.className = product.stock > 0
            ? "bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-xs font-medium"
            : "bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full text-xs font-medium";

        ratingRow.append(stars, sku, stockBadge);
        const tagRow = document.createElement("div");
        tagRow.className = "flex flex-wrap gap-2";
        (product.tags || []).forEach(tag => {
            const pill = document.createElement("span");
            pill.textContent = tag;
            pill.className = "bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-xs capitalize";
            tagRow.appendChild(pill);
        });
        const price = document.createElement("p");
        price.textContent = `$${product.price.toFixed(2)}`;
        price.className = "text-2xl font-bold text-sky-700";
        const desc = document.createElement("p");
        desc.textContent = product.description;
        desc.className = "text-slate-700 leading-relaxed";
        const actionRow = document.createElement("div");
        actionRow.className = "flex items-center gap-3 mt-2";
        const qtyInput = document.createElement("input");
        qtyInput.type = "number";
        qtyInput.min = "1";
        qtyInput.value = "1";
        qtyInput.className = "w-20 border border-slate-300 rounded-lg px-3 py-2 text-center";
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.textContent = "+ Add to Cart";
        addBtn.className = "bg-sky-600 hover:bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg cursor-pointer";
        addBtn.addEventListener("click", () => {
            const qty = Math.max(1, Math.floor(Number(qtyInput.value) || 1));
            addToCart(product, qty);
        });
        actionRow.append(qtyInput, addBtn);
        infoCol.append(title, ratingRow, tagRow, price, desc, actionRow);
        detail.append(imgCol, infoCol);
        const specsBox = document.querySelector("#productSpecs");
        specsBox.innerHTML = "";
        const dim = product.dimensions;
        const specRows = [
            ["Brand", product.brand || "N/A"],
            ["SKU", product.sku],
            ["Weight", `${product.weight} kg`],
            ["Dimensions", dim ? `${dim.width} × ${dim.height} × ${dim.depth} cm` : "N/A"],
            ["Warranty", product.warrantyInformation],
            ["Shipping", product.shippingInformation],
            ["Return Policy", product.returnPolicy]
        ];

        const specList = document.createElement("dl");
        specList.className = "grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3";
        specRows.forEach(([label, value]) => {
            const row = document.createElement("div");
            row.className = "flex justify-between border-b border-slate-100 pb-2";
            const dt = document.createElement("dt");
            dt.textContent = label;
            dt.className = "font-semibold text-slate-600";
            const dd = document.createElement("dd");
            dd.textContent = value;
            dd.className = "text-slate-900";
            row.append(dt, dd);
            specList.appendChild(row);
        });
        specsBox.appendChild(specList);
        const reviewsBox = document.querySelector("#productReviews");
        reviewsBox.innerHTML = "";
        const reviews = product.reviews || [];
        if (reviews.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "No reviews yet.";
            empty.className = "text-slate-500";
            reviewsBox.appendChild(empty);
        } else {
            reviews.forEach(rev => {
                const card = document.createElement("div");
                card.className = "border-b border-slate-100 pb-3 last:border-b-0";
                const header = document.createElement("div");
                header.className = "flex items-center justify-between text-sm mb-1";
                const revStars = document.createElement("span");
                revStars.textContent = formatStars(rev.rating);
                revStars.className = "text-amber-500 font-semibold";
                const revDate = document.createElement("span");
                revDate.textContent = new Date(rev.date).toLocaleDateString("en-CA", {
                    year: "numeric", month: "short", day: "numeric"
                });
                revDate.className = "text-xs text-slate-400";
                header.append(revStars, revDate);
                const author = document.createElement("p");
                author.textContent = rev.reviewerName;
                author.className = "font-semibold text-sm text-slate-800";
                const comment = document.createElement("p");
                comment.textContent = rev.comment;
                comment.className = "text-sm text-slate-600 mt-0.5";
                card.append(header, author, comment);
                reviewsBox.appendChild(card);
            });
        }
        setProductTab("specs");
    }
    function setProductTab(tab) {
        // Helps set the view between specifications and reviews on the 
        // single product page.
        const specsBtn = document.querySelector("#tabSpecsBtn");
        const reviewsBtn = document.querySelector("#tabReviewsBtn");
        const specsBox = document.querySelector("#productSpecs");
        const reviewsBox = document.querySelector("#productReviews");

        const active = "px-6 py-3 font-semibold text-sm border-b-2 border-sky-600 text-sky-600 cursor-pointer";
        const inactive = "px-6 py-3 font-semibold text-sm border-b-2 border-transparent text-slate-500 hover:text-slate-800 cursor-pointer";

        if (tab === "specs") {
            specsBtn.className = active;
            reviewsBtn.className = inactive;
            specsBox.classList.remove("hidden");
            reviewsBox.classList.add("hidden");
        } else {
            reviewsBtn.className = active;
            specsBtn.className = inactive;
            reviewsBox.classList.remove("hidden");
            specsBox.classList.add("hidden");
        }
    }

    document.querySelector("#tabSpecsBtn").addEventListener("click", () => setProductTab("specs"));
    document.querySelector("#tabReviewsBtn").addEventListener("click", () => setProductTab("reviews"));

    function renderHomeFeatured(itemList) {
        // Select the 4 highest-rated products and render them on the home page
        const grid = document.querySelector("#featuredGrid");
        grid.innerHTML = "";

        const featured = [...itemList].sort((a, b) => b.rating - a.rating).slice(0, 4);

        featured.forEach(item => {
            const card = document.createElement("div");
            card.className = "bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition cursor-pointer";
            card.addEventListener("click", () => {
                renderSingleProduct(item);
                setView("product");
            });

            const img = document.createElement("img");
            img.src = item.thumbnail;
            img.alt = item.title;
            img.className = "w-full h-48 object-contain mb-4";

            const title = document.createElement("h3");
            title.textContent = item.title;
            title.className = "font-semibold text-slate-800 mb-1";

            const rating = document.createElement("span");
            rating.textContent = `${formatStars(item.rating)} (${item.rating.toFixed(1)})`;
            rating.className = "text-amber-500 text-xs mb-2";

            const price = document.createElement("span");
            price.textContent = `$${item.price.toFixed(2)}`;
            price.className = "font-bold text-sky-700 text-lg";

            card.append(img, title, rating, price);
            grid.appendChild(card);
        });
    }
    function renderCart() {
        // Renders carts item rows, decides if checkout controls should be usable
        // and updates totals
        const container = document.querySelector("#cartItems");
        container.innerHTML = "";
        if (cart.length===0){
            document.querySelector("#shippingMethod").disabled = true;
            document.querySelector("#shippingCountry").disabled = true;
            document.querySelector("#checkoutBtn").disabled = true;
            const msg = document.createElement("p");
            msg.textContent = "Your shopping cart is empty.";
            msg.className = "text-slate-500 text-center py-6";
            container.appendChild(msg);
            updateCartSummary();
            return;
        }else{
            document.querySelector("#shippingMethod").disabled = false;
            document.querySelector("#shippingCountry").disabled = false;
            document.querySelector("#checkoutBtn").disabled = false;
        }

        cart.forEach((item) => {
            const row = document.createElement("div");
            row.className = "grid grid-cols-12 items-center py-3 text-sm";

            const itemCol = document.createElement("div");
            itemCol.className = "col-span-6 flex items-center gap-3";

            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.textContent = "−";
            removeBtn.className = "w-7 h-7 rounded bg-red-100 text-red-700 hover:bg-red-200 font-bold cursor-pointer";
            removeBtn.addEventListener("click", () => {
                const index = cart.findIndex(c => c.product.id === item.product.id);
                if (index !== -1) {
                    cart.splice(index, 1);
                }
                updateCartCount();
                updateCartStorage();
                renderCart();
            });

            const img = document.createElement("img");
            img.src = item.product.thumbnail;
            img.alt = item.product.title;
            img.className = "w-12 h-12 object-contain";

            const title = document.createElement("span");
            title.textContent = item.product.title;
            title.className = "font-medium text-slate-800";

            itemCol.appendChild(removeBtn);
            itemCol.appendChild(img);
            itemCol.appendChild(title);

            const priceCol = document.createElement("div");
            priceCol.className = "col-span-2 text-right";
            priceCol.textContent = `$${item.product.price.toFixed(2)}`;

            const qtyCol = document.createElement("div");
            qtyCol.className = "col-span-2 text-center";
            qtyCol.textContent = item.quantity;

            const subCol = document.createElement("div");
            subCol.className = "col-span-2 text-right font-semibold";
            subCol.textContent = `$${(item.product.price * item.quantity).toFixed(2)}`;

            row.appendChild(itemCol);
            row.appendChild(priceCol);
            row.appendChild(qtyCol);
            row.appendChild(subCol);
            container.appendChild(row);
        });

        updateCartSummary();
    }

    document.querySelector("#shippingMethod").addEventListener("change", updateCartSummary);
    document.querySelector("#shippingCountry").addEventListener("change", updateCartSummary);

    function initProds(productList) {
        // Initializes everything with the given product data and starts the render for all
        // initial views
        products = productList;
        buildFilterSidebar(products);
        renderCategories(products);
        renderHomeFeatured(products);
        applyFiltersAndSort();
    }

    const savedProducts = JSON.parse(localStorage.getItem("products"));
    if (savedProducts && savedProducts.length > 0) {
        initProds(savedProducts);
    } else {
        fetch(API_URL)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                const list = Array.isArray(data) ? data : data.products;
                localStorage.setItem("products", JSON.stringify(list));
                initProds(list);
            })
            .catch(err => console.error("Failed to load products:", err));
    }

} );