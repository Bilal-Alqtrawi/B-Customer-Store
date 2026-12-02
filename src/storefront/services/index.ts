/**
 * Service barrel — single import point for all API operations.
 */
export * as productsService from "./products.service";
export * as cartService from "./cart.service";
export * as ordersService from "./orders.service";
export * as paymentsService from "./payments.service";
export * as wishlistService from "./wishlist.service";

// Convenience re-exports for hooks and pages
export { getProducts, getProductById, getFeaturedProducts, getCategories, searchProducts, getRelatedProducts } from "./products.service";
export { getCart, addToCart, updateCartItemQuantity, removeFromCart, clearCart, getCartSummary, addCartItem, updateQuantity, deleteCartItem } from "./cart.service";
export { placeOrder, getMyOrders, trackOrder, cancelOrder } from "./orders.service";
export { authorizePayment, getPaymentSettings } from "./payments.service";
export { getWishlist, addToWishlist, removeFromWishlist, toggleWishlist, isInWishlist } from "./wishlist.service";
