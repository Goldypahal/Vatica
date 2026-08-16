import { create } from 'zustand';
import type { User } from 'firebase/auth';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  addItem: (product: any) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  toggleCart: () => void;
  clearCart: () => void;
  getCartTotal: () => number;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  isOpen: false,
  addItem: (product) => {
    set((state) => {
      const existingItem = state.items.find(item => item.id === product.id);
      if (existingItem) {
        return {
          items: state.items.map(item => 
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        };
      }
      return { items: [...state.items, { ...product, quantity: 1 }] };
    });
    // Open cart when item added
    set({ isOpen: true });
  },
  removeItem: (id) => set((state) => ({
    items: state.items.filter(item => item.id !== id)
  })),
  updateQuantity: (id, quantity) => set((state) => ({
    items: quantity <= 0 
      ? state.items.filter(item => item.id !== id)
      : state.items.map(item => item.id === id ? { ...item, quantity } : item)
  })),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  clearCart: () => set({ items: [] }),
  getCartTotal: () => {
    return get().items.reduce((total, item) => total + (item.price * item.quantity), 0);
  }
}));

interface AuthStore {
  user: User | null;
  authModalOpen: boolean;
  guestMode: boolean;
  setUser: (user: User | null) => void;
  setAuthModalOpen: (isOpen: boolean) => void;
  setGuestMode: (isGuest: boolean) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  authModalOpen: false,
  guestMode: false,
  setUser: (user) => set({ user }),
  setAuthModalOpen: (isOpen) => set({ authModalOpen: isOpen }),
  setGuestMode: (isGuest) => set({ guestMode: isGuest })
}));
