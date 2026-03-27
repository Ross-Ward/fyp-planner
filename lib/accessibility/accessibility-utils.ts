// Accessibility utilities for WCAG 2.1 AA compliance

// Focus management utilities
export class FocusManager {
  private static focusStack: HTMLElement[] = [];
  private static trapStack: HTMLElement[] = [];

  // Store current focus and set new focus
  static storeFocus(newFocus?: HTMLElement) {
    const currentFocus = document.activeElement as HTMLElement;
    if (currentFocus && currentFocus !== document.body) {
      this.focusStack.push(currentFocus);
    }
    
    if (newFocus) {
      newFocus.focus();
    }
  }

  // Restore previous focus
  static restoreFocus() {
    const previousFocus = this.focusStack.pop();
    if (previousFocus && document.contains(previousFocus)) {
      previousFocus.focus();
    }
  }

  // Trap focus within an element
  static trapFocus(element: HTMLElement) {
    this.trapStack.push(element);
    
    const focusableElements = this.getFocusableElements(element);
    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    element.addEventListener('keydown', handleKeyDown);
    firstElement.focus();

    return () => {
      element.removeEventListener('keydown', handleKeyDown);
      this.trapStack.pop();
    };
  }

  // Get all focusable elements within a container
  static getFocusableElements(container: HTMLElement): HTMLElement[] {
    const focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ].join(', ');

    return Array.from(container.querySelectorAll(focusableSelectors))
      .filter(el => {
        const element = el as HTMLElement;
        return element.offsetWidth > 0 && 
               element.offsetHeight > 0 && 
               !element.hidden &&
               window.getComputedStyle(element).visibility !== 'hidden';
      }) as HTMLElement[];
  }

  // Move focus to next/previous focusable element
  static moveFocus(direction: 'next' | 'previous', container?: HTMLElement) {
    const focusableElements = this.getFocusableElements(container || document.body);
    const currentIndex = focusableElements.indexOf(document.activeElement as HTMLElement);
    
    let nextIndex: number;
    if (direction === 'next') {
      nextIndex = currentIndex + 1;
      if (nextIndex >= focusableElements.length) nextIndex = 0;
    } else {
      nextIndex = currentIndex - 1;
      if (nextIndex < 0) nextIndex = focusableElements.length - 1;
    }

    focusableElements[nextIndex]?.focus();
  }
}

// Screen reader utilities
export class ScreenReaderUtils {
  private static announceElement: HTMLElement | null = null;

  // Initialize screen reader announcements
  static init() {
    if (this.announceElement) return;

    this.announceElement = document.createElement('div');
    this.announceElement.setAttribute('aria-live', 'polite');
    this.announceElement.setAttribute('aria-atomic', 'true');
    this.announceElement.className = 'sr-only';
    this.announceElement.style.cssText = `
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0, 0, 0, 0) !important;
      white-space: nowrap !important;
      border: 0 !important;
    `;
    
    document.body.appendChild(this.announceElement);
  }

  // Announce message to screen readers
  static announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
    if (!this.announceElement) this.init();
    
    this.announceElement!.setAttribute('aria-live', priority);
    this.announceElement!.textContent = message;
    
    // Clear after announcement
    setTimeout(() => {
      if (this.announceElement) {
        this.announceElement.textContent = '';
      }
    }, 1000);
  }

  // Announce loading state
  static announceLoading(message: string = 'Loading...') {
    this.announce(message, 'polite');
  }

  // Announce error
  static announceError(message: string) {
    this.announce(`Error: ${message}`, 'assertive');
  }

  // Announce success
  static announceSuccess(message: string) {
    this.announce(`Success: ${message}`, 'polite');
  }
}

// Keyboard navigation utilities
export class KeyboardNavigation {
  // Handle arrow key navigation for lists/grids
  static handleArrowNavigation(
    event: KeyboardEvent,
    items: HTMLElement[],
    currentIndex: number,
    options: {
      orientation?: 'horizontal' | 'vertical' | 'both';
      wrap?: boolean;
      columns?: number;
    } = {}
  ): number {
    const { orientation = 'vertical', wrap = true, columns = 1 } = options;
    let newIndex = currentIndex;

    switch (event.key) {
      case 'ArrowUp':
        if (orientation === 'vertical' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex - columns;
          if (newIndex < 0) {
            newIndex = wrap ? items.length - 1 : currentIndex;
          }
        }
        break;

      case 'ArrowDown':
        if (orientation === 'vertical' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex + columns;
          if (newIndex >= items.length) {
            newIndex = wrap ? 0 : currentIndex;
          }
        }
        break;

      case 'ArrowLeft':
        if (orientation === 'horizontal' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex - 1;
          if (newIndex < 0) {
            newIndex = wrap ? items.length - 1 : currentIndex;
          }
        }
        break;

      case 'ArrowRight':
        if (orientation === 'horizontal' || orientation === 'both') {
          event.preventDefault();
          newIndex = currentIndex + 1;
          if (newIndex >= items.length) {
            newIndex = wrap ? 0 : currentIndex;
          }
        }
        break;

      case 'Home':
        event.preventDefault();
        newIndex = 0;
        break;

      case 'End':
        event.preventDefault();
        newIndex = items.length - 1;
        break;
    }

    if (newIndex !== currentIndex && items[newIndex]) {
      items[newIndex].focus();
    }

    return newIndex;
  }

  // Handle escape key to close modals/dropdowns
  static handleEscape(event: KeyboardEvent, callback: () => void) {
    if (event.key === 'Escape') {
      event.preventDefault();
      callback();
    }
  }

  // Handle enter/space for button-like elements
  static handleActivation(event: KeyboardEvent, callback: () => void) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      callback();
    }
  }
}

// Color contrast utilities
export class ColorContrastUtils {
  // Calculate relative luminance
  static getRelativeLuminance(color: string): number {
    const rgb = this.hexToRgb(color);
    if (!rgb) return 0;

    const [r, g, b] = rgb.map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Calculate contrast ratio between two colors
  static getContrastRatio(color1: string, color2: string): number {
    const lum1 = this.getRelativeLuminance(color1);
    const lum2 = this.getRelativeLuminance(color2);
    
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    
    return (brightest + 0.05) / (darkest + 0.05);
  }

  // Check if contrast ratio meets WCAG standards
  static meetsWCAGStandards(
    color1: string, 
    color2: string, 
    level: 'AA' | 'AAA' = 'AA',
    size: 'normal' | 'large' = 'normal'
  ): boolean {
    const ratio = this.getContrastRatio(color1, color2);
    
    if (level === 'AAA') {
      return size === 'large' ? ratio >= 4.5 : ratio >= 7;
    } else {
      return size === 'large' ? ratio >= 3 : ratio >= 4.5;
    }
  }

  // Convert hex to RGB
  private static hexToRgb(hex: string): [number, number, number] | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16)
    ] : null;
  }
}

// Reduced motion utilities
export class ReducedMotionUtils {
  // Check if user prefers reduced motion
  static prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // Apply animation only if motion is not reduced
  static conditionalAnimation(
    element: HTMLElement,
    animation: () => void,
    fallback?: () => void
  ) {
    if (this.prefersReducedMotion()) {
      fallback?.();
    } else {
      animation();
    }
  }

  // Get animation duration based on motion preference
  static getAnimationDuration(normalDuration: number): number {
    return this.prefersReducedMotion() ? 0 : normalDuration;
  }
}

// High contrast mode utilities
export class HighContrastUtils {
  // Check if high contrast mode is enabled
  static isHighContrastMode(): boolean {
    return window.matchMedia('(prefers-contrast: high)').matches;
  }

  // Apply high contrast styles
  static applyHighContrastStyles(element: HTMLElement) {
    if (this.isHighContrastMode()) {
      element.classList.add('high-contrast');
    }
  }

  // Remove high contrast styles
  static removeHighContrastStyles(element: HTMLElement) {
    element.classList.remove('high-contrast');
  }
}

// Text scaling utilities
export class TextScalingUtils {
  // Check current zoom level
  static getZoomLevel(): number {
    return Math.round(window.devicePixelRatio * 100) / 100;
  }

  // Adjust layout for text scaling
  static adjustForTextScaling(element: HTMLElement, baseSize: number) {
    const zoomLevel = this.getZoomLevel();
    if (zoomLevel > 1.5) {
      element.style.fontSize = `${baseSize / zoomLevel}px`;
    }
  }
}

// Initialize accessibility utilities
export function initializeAccessibility() {
  ScreenReaderUtils.init();
  
  // Add global keyboard event listeners
  document.addEventListener('keydown', (event) => {
    // Global escape handler for modals
    if (event.key === 'Escape') {
      const openModal = document.querySelector('[role="dialog"][aria-hidden="false"]');
      if (openModal) {
        const closeButton = openModal.querySelector('[aria-label*="close"], [aria-label*="Close"]') as HTMLElement;
        closeButton?.click();
      }
    }
  });

  // Monitor for high contrast mode changes
  window.matchMedia('(prefers-contrast: high)').addEventListener('change', (e) => {
    document.body.classList.toggle('high-contrast', e.matches);
  });

  // Monitor for reduced motion changes
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    document.body.classList.toggle('reduce-motion', e.matches);
  });

  // Set initial classes
  if (HighContrastUtils.isHighContrastMode()) {
    document.body.classList.add('high-contrast');
  }
  
  if (ReducedMotionUtils.prefersReducedMotion()) {
    document.body.classList.add('reduce-motion');
  }
}