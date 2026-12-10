(() => {
  const STORAGE_KEY = 'elManantialInventory';
  const originalFetch = window.fetch.bind(window);
  const defaultInventory = [
    { id: 1, name: 'Concentrado Lechero 22%', category: 'feed', stock: 2450, unit: 'kg', status: 'OK' },
    { id: 2, name: 'Sales Minerales Premium', category: 'feed', stock: 45, unit: 'kg', status: 'BAJO' },
    { id: 3, name: 'Vacuna Antiaftosa (Frasco 50 ds)', category: 'medicine', stock: 2, unit: 'unidades', status: 'CRÍTICO' },
    { id: 4, name: 'Antibiótico Oxitetraciclina', category: 'medicine', stock: 12, unit: 'frascos', status: 'OK' },
    { id: 5, name: 'Sellador de Pezones (Post-ordeño)', category: 'galones', stock: 15, unit: 'galones', status: 'BAJO' }
  ];

  function loadInventory() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (error) {
      console.warn('No se pudo leer el inventario local; se cargarán los datos iniciales.', error);
    }

    return defaultInventory.map(item => ({ ...item }));
  }

  function saveInventory(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function getStatus(stock, category) {
    if (Number(stock) <= 2 && String(category).toLowerCase() === 'medicine') return 'CRÍTICO';
    return Number(stock) <= 10 ? 'BAJO' : 'OK';
  }

  function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  window.fetch = async function (input, init = {}) {
    let url;
    try {
      url = new URL(input instanceof Request ? input.url : input, window.location.href);
    } catch (error) {
      return originalFetch(input, init);
    }

    // Solo intercepta las rutas de inventario; el resto de solicitudes conserva fetch normal.
    if (!/^\/api\/inventory(?:\/|$)/.test(url.pathname)) {
      return originalFetch(input, init);
    }

    const method = String(init.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const parts = url.pathname.split('/').filter(Boolean).slice(2);
    const items = loadInventory();

    if (parts.length === 0 && method === 'GET') {
      return jsonResponse(items);
    }

    if (parts.length === 0 && method === 'POST') {
      try {
        const rawBody = init.body !== undefined
          ? init.body
          : (input instanceof Request ? await input.clone().text() : '');
        const body = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
        const stock = Number(body && body.stock);

        if (!body || typeof body.name !== 'string' || !body.name.trim() ||
            typeof body.category !== 'string' || !Number.isFinite(stock) || stock < 0 ||
            typeof body.unit !== 'string' || !body.unit.trim()) {
          return jsonResponse({ error: 'Invalid inventory item' }, 400);
        }

        const item = {
          id: items.reduce((maxId, current) => Math.max(maxId, Number(current.id) || 0), 0) + 1,
          name: body.name.trim(),
          category: body.category,
          stock,
          unit: body.unit.trim(),
          status: getStatus(stock, body.category)
        };
        items.push(item);
        saveInventory(items);
        return jsonResponse(item, 201);
      } catch (error) {
        return jsonResponse({ error: 'Invalid body' }, 400);
      }
    }

    if (parts.length === 2 && parts[1] === 'stock' && method === 'PUT') {
      const itemId = Number(parts[0]);
      if (!Number.isInteger(itemId)) return jsonResponse({ error: 'Invalid item id' }, 400);

      try {
        const rawBody = init.body !== undefined
          ? init.body
          : (input instanceof Request ? await input.clone().text() : '');
        const body = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
        const stock = Number(body && body.stock);
        if (!Number.isFinite(stock) || stock < 0) {
          return jsonResponse({ error: 'Invalid stock value' }, 400);
        }

        const item = items.find(entry => Number(entry.id) === itemId);
        if (!item) return jsonResponse({ error: 'Inventory item not found' }, 404);

        item.stock = stock;
        item.status = getStatus(stock, item.category);
        saveInventory(items);
        return jsonResponse(item);
      } catch (error) {
        return jsonResponse({ error: 'Invalid body' }, 400);
      }
    }

    return jsonResponse({ error: 'Endpoint not found' }, 404);
  };

  console.info('Local inventory fallback initialized successfully.');
})();
