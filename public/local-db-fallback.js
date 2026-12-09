        if (parts.length === 3 && parts[2] === 'stock' && method === 'PUT') {
          const itemId = parseInt(parts[1]);
          const item = db.inventory.find(i => i.id === itemId);
          if (item) {
            try {
              const body = JSON.parse(options.body);
              item.stock = body.stock;
              if (item.stock <= 2 && item.category === 'medicine') {
                item.status = 'CRÍTICO';
              } else if (item.stock <= 10) {
                item.status = 'BAJO';
              } else {
                item.status = 'OK';
              }
              saveDb(db);
              return new Response(JSON.stringify(item), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
              });
            } catch (e) {
              return new Response(JSON.stringify({ error: 'Invalid body' }), { status: 400 });
            }
          }
        }
      }

      return new Response(JSON.stringify({ error: 'Endpoint not found' }), { status: 404 });
    }

    return originalFetch.apply(this, arguments);
  };

  console.info("Local DB Fallback initialized successfully with SQLite3 support (40 static animals from A-101 to B-220).");
})();
