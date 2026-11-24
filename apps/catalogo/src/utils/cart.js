export function mergeCarts(localCart, dbCart) {
  const merged = [...(dbCart || [])];
  if (localCart && localCart.length > 0) {
    localCart.forEach(localItem => {
      const existingIdx = merged.findIndex(dbItem => dbItem.idCart === localItem.idCart);
      if (existingIdx > -1) {
        // El producto ya existe en el carrito: no sumamos cantidades para evitar duplicados en recargas (F5).
        // Se preserva la cantidad existente (o la mayor si cambió como invitado), respetando el stock disponible.
        const targetQty = Math.max(merged[existingIdx].cantidad, localItem.cantidad);
        const maxStock = merged[existingIdx].maxStock || localItem.maxStock || 99;
        merged[existingIdx].cantidad = Math.min(targetQty, maxStock);
      } else {
        merged.push(localItem);
      }
    });
  }
  return merged;
}
