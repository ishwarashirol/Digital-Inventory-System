/**
 * Interactive Point-of-Sale (POS) Cart, Live Search, Stock Guard, and Checkout.
 */
document.addEventListener('DOMContentLoaded', () => {
    const currency = window.POS_CURRENCY || '₹';
    const cart = new Map(); // productId -> { id, code, name, price, stock, qty }

    const searchInput = document.getElementById('posSearchInput');
    const categoryFilter = document.getElementById('posCategoryFilter');
    const productCards = Array.from(document.querySelectorAll('.pos-product-card'));
    const noProductsMsg = document.getElementById('posNoProductsMsg');

    const cartTableBody = document.getElementById('cartTableBody');
    const taxRateInput = document.getElementById('posTaxRate');
    const subtotalEl = document.getElementById('cartSubtotal');
    const taxRateLabelEl = document.getElementById('cartTaxRateLabel');
    const taxAmountEl = document.getElementById('cartTaxAmount');
    const grandTotalEl = document.getElementById('cartGrandTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const clearCartBtn = document.getElementById('clearCartBtn');
    const alertBox = document.getElementById('posAlertBox');

    function showPosAlert(message, type = 'danger') {
        alertBox.className = `alert alert-${type} border-0 bg-${type} bg-opacity-25 text-light mb-3`;
        alertBox.textContent = message;
        alertBox.classList.remove('d-none');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function hidePosAlert() {
        alertBox.classList.add('d-none');
    }

    function filterProducts() {
        const q = (searchInput.value || '').trim().toLowerCase();
        const catId = categoryFilter.value;
        let visibleCount = 0;

        productCards.forEach(card => {
            const col = card.closest('.col-12');
            const name = (card.dataset.name || '').toLowerCase();
            const code = (card.dataset.code || '').toLowerCase();
            const cardCat = card.dataset.categoryId || '';

            const matchesQuery = !q || name.includes(q) || code.includes(q);
            const matchesCat = !catId || cardCat === catId;

            if (matchesQuery && matchesCat) {
                col.classList.remove('d-none');
                visibleCount++;
            } else {
                col.classList.add('d-none');
            }
        });

        noProductsMsg.classList.toggle('d-none', visibleCount > 0);
    }

    searchInput.addEventListener('input', filterProducts);
    categoryFilter.addEventListener('change', filterProducts);

    productCards.forEach(card => {
        card.addEventListener('click', () => {
            const stock = parseInt(card.dataset.stock, 10) || 0;
            if (stock <= 0) {
                showPosAlert(`"${card.dataset.name}" is currently out of stock.`, 'warning');
                return;
            }

            const id = parseInt(card.dataset.id, 10);
            const existing = cart.get(id);
            if (existing) {
                if (existing.qty >= stock) {
                    showPosAlert(`Cannot add more "${existing.name}". Only ${stock} units available in stock.`, 'warning');
                    return;
                }
                existing.qty += 1;
            } else {
                cart.set(id, {
                    id,
                    code: card.dataset.code,
                    name: card.dataset.name,
                    price: parseFloat(card.dataset.price),
                    stock,
                    qty: 1
                });
            }
            hidePosAlert();
            renderCart();
        });
    });

    function renderCart() {
        cartTableBody.innerHTML = '';

        if (cart.size === 0) {
            cartTableBody.innerHTML = `
                <tr id="emptyCartRow">
                    <td colspan="4" class="text-center text-secondary py-4">
                        Click any product on the left to add it to the cart.
                    </td>
                </tr>`;
            updateTotals();
            return;
        }

        cart.forEach(item => {
            const lineTotal = (item.price * item.qty).toFixed(2);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div class="fw-semibold text-light small">${escapeHtml(item.name)}</div>
                    <div class="text-secondary" style="font-size: 0.72rem;">
                        ${currency}${item.price.toFixed(2)} &bull; Stock: ${item.stock}
                    </div>
                </td>
                <td class="text-center">
                    <div class="input-group input-group-sm justify-content-center">
                        <button class="btn btn-outline-navy qty-dec" type="button" data-id="${item.id}">-</button>
                        <input type="number" class="form-control text-center px-1 qty-input"
                               value="${item.qty}" min="1" max="${item.stock}" data-id="${item.id}" style="max-width: 46px;"/>
                        <button class="btn btn-outline-navy qty-inc" type="button" data-id="${item.id}">+</button>
                    </div>
                </td>
                <td class="text-end tabular-nums fw-semibold text-light small">
                    ${currency}${lineTotal}
                </td>
                <td class="text-end">
                    <button type="button" class="btn btn-sm text-danger p-0 px-1 remove-item" data-id="${item.id}" title="Remove">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </td>
            `;
            cartTableBody.appendChild(tr);
        });

        cartTableBody.querySelectorAll('.qty-dec').forEach(btn => {
            btn.addEventListener('click', () => changeQty(parseInt(btn.dataset.id, 10), -1));
        });
        cartTableBody.querySelectorAll('.qty-inc').forEach(btn => {
            btn.addEventListener('click', () => changeQty(parseInt(btn.dataset.id, 10), 1));
        });
        cartTableBody.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', () => {
                cart.delete(parseInt(btn.dataset.id, 10));
                renderCart();
            });
        });
        cartTableBody.querySelectorAll('.qty-input').forEach(input => {
            input.addEventListener('change', () => {
                const id = parseInt(input.dataset.id, 10);
                const item = cart.get(id);
                if (!item) return;
                let val = parseInt(input.value, 10);
                if (isNaN(val) || val < 1) val = 1;
                if (val > item.stock) {
                    val = item.stock;
                    showPosAlert(`Only ${item.stock} units of "${item.name}" are available.`, 'warning');
                }
                item.qty = val;
                renderCart();
            });
        });

        updateTotals();
    }

    function changeQty(productId, delta) {
        const item = cart.get(productId);
        if (!item) return;
        const nextQty = item.qty + delta;
        if (nextQty <= 0) {
            cart.delete(productId);
        } else if (nextQty > item.stock) {
            showPosAlert(`Cannot exceed available stock (${item.stock}) for "${item.name}".`, 'warning');
            return;
        } else {
            item.qty = nextQty;
            hidePosAlert();
        }
        renderCart();
    }

    function updateTotals() {
        let subtotal = 0;
        cart.forEach(item => {
            subtotal += item.price * item.qty;
        });

        let taxRate = parseFloat(taxRateInput.value);
        if (isNaN(taxRate) || taxRate < 0) taxRate = 0;
        if (taxRate > 100) taxRate = 100;

        const taxAmount = (subtotal * taxRate) / 100;
        const grandTotal = subtotal + taxAmount;

        subtotalEl.textContent = `${currency}${subtotal.toFixed(2)}`;
        taxRateLabelEl.textContent = taxRate.toFixed(2).replace(/\.00$/, '');
        taxAmountEl.textContent = `${currency}${taxAmount.toFixed(2)}`;
        grandTotalEl.textContent = `${currency}${grandTotal.toFixed(2)}`;
    }

    taxRateInput.addEventListener('input', updateTotals);

    clearCartBtn.addEventListener('click', () => {
        cart.clear();
        hidePosAlert();
        renderCart();
    });

    checkoutBtn.addEventListener('click', async () => {
        if (cart.size === 0) {
            showPosAlert('Your cart is empty. Please add at least one product before completing the sale.', 'warning');
            return;
        }

        const taxRate = parseFloat(taxRateInput.value);
        if (isNaN(taxRate) || taxRate < 0 || taxRate > 100) {
            showPosAlert('Please enter a valid GST / Tax percentage between 0 and 100.', 'danger');
            return;
        }

        const customerVal = document.getElementById('posCustomerSelect').value;
        const paymentRadio = document.querySelector('input[name="paymentMethod"]:checked');
        const notes = document.getElementById('posNotes').value;

        const payload = {
            customerId: customerVal ? parseInt(customerVal, 10) : null,
            taxRate,
            paymentMethod: paymentRadio ? paymentRadio.value : 'CASH',
            notes,
            items: Array.from(cart.values()).map(i => ({ productId: i.id, quantity: i.qty }))
        };

        checkoutBtn.disabled = true;
        checkoutBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';

        try {
            const response = await fetch('/api/billing/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getCsrfHeaders()
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (!response.ok || !data.success) {
                showPosAlert(data.message || 'Could not complete checkout.', 'danger');
                checkoutBtn.disabled = false;
                checkoutBtn.innerHTML = '<i class="bi bi-check2-circle me-2"></i>Complete Sale & Generate Invoice';
                return;
            }

            window.location.href = data.redirectUrl;
        } catch (err) {
            showPosAlert('Network error while saving invoice. Please try again.', 'danger');
            checkoutBtn.disabled = false;
            checkoutBtn.innerHTML = '<i class="bi bi-check2-circle me-2"></i>Complete Sale & Generate Invoice';
        }
    });

    // Quick Add Customer from POS
    const saveQuickCustBtn = document.getElementById('saveQuickCustomerBtn');
    if (saveQuickCustBtn) {
        saveQuickCustBtn.addEventListener('click', async () => {
            const errEl = document.getElementById('quickCustError');
            errEl.classList.add('d-none');

            const fullName = document.getElementById('qcFullName').value.trim();
            const phoneNumber = document.getElementById('qcPhone').value.trim();
            const email = document.getElementById('qcEmail').value.trim();
            const address = document.getElementById('qcAddress').value.trim();

            if (!fullName || !phoneNumber) {
                errEl.textContent = 'Full Name and Phone Number are required.';
                errEl.classList.remove('d-none');
                return;
            }

            try {
                const resp = await fetch('/api/billing/customers', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getCsrfHeaders()
                    },
                    body: JSON.stringify({ fullName, phoneNumber, email, address })
                });
                const data = await resp.json();
                if (!resp.ok || !data.success) {
                    errEl.textContent = data.message || 'Unable to save customer.';
                    errEl.classList.remove('d-none');
                    return;
                }

                const select = document.getElementById('posCustomerSelect');
                const opt = document.createElement('option');
                opt.value = data.id;
                opt.textContent = `${data.fullName} (${data.phoneNumber})`;
                opt.selected = true;
                select.appendChild(opt);

                document.getElementById('qcFullName').value = '';
                document.getElementById('qcPhone').value = '';
                document.getElementById('qcEmail').value = '';
                document.getElementById('qcAddress').value = '';

                const modalEl = document.getElementById('quickCustomerModal');
                bootstrap.Modal.getInstance(modalEl).hide();
            } catch (err) {
                errEl.textContent = 'Request failed. Please try again.';
                errEl.classList.remove('d-none');
            }
        });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    renderCart();
});
