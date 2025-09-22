/**
 * SES (Secure EcmaScript) Compatibility Utilities
 * 
 * This module provides utilities to handle conflicts with browser extensions
 * that implement SES lockdown, which can interfere with normal JavaScript execution.
 * 
 * Common issues:
 * - Property access errors on objects
 * - Console method lockdown
 * - Global object modifications
 * - Symbol and intrinsic modifications
 */

/**
 * Detects if SES lockdown extension is active
 */
export function detectSESLockdown(): boolean {
  if (typeof window === 'undefined') return false;
  
  // Check for lockdown scripts
  const lockdownScripts = document.querySelectorAll('script[src*="lockdown"]');
  if (lockdownScripts.length > 0) return true;
  
  // Check for SES-specific global modifications
  if (typeof window.console?.groupCollapsed === 'function') {
    try {
      // SES often modifies console methods
      const consoleStr = window.console.toString();
      if (consoleStr.includes('lockdown') || consoleStr.includes('SES')) {
        return true;
      }
    } catch (e) {
      // If we can't access console.toString, it might be locked down
      return true;
    }
  }
  
  return false;
}

/**
 * Sets up defensive measures against SES lockdown conflicts
 */
export function setupSESCompatibility(): void {
  if (typeof window === 'undefined') return;
  
  const isSESActive = detectSESLockdown();
  
  if (isSESActive) {
    console.warn('SES lockdown detected. Setting up compatibility measures...');
    
    // 1. Global error handler for SES exceptions
    window.addEventListener('error', (event) => {
      if (event.message && event.message.includes('SES_UNCAUGHT_EXCEPTION')) {
        console.warn('SES error intercepted and handled:', event.message);
        event.preventDefault();
        return false;
      }
    });
    
    // 2. Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      if (event.reason && typeof event.reason === 'string' && event.reason.includes('SES')) {
        console.warn('SES promise rejection intercepted:', event.reason);
        event.preventDefault();
      }
    });
    
    // 3. Console method protection
    try {
      const originalConsole = { ...window.console };
      
      // Wrap console methods with try-catch
      ['log', 'warn', 'error', 'info', 'debug'].forEach(method => {
        if (typeof originalConsole[method] === 'function') {
          window.console[method] = function(...args: any[]) {
            try {
              originalConsole[method].apply(console, args);
            } catch (e) {
              // Fallback to basic logging if console is locked down
              try {
                originalConsole.log(`[${method.toUpperCase()}]`, ...args);
              } catch (e2) {
                // Last resort - do nothing to prevent crashes
              }
            }
          };
        }
      });
    } catch (e) {
      console.warn('Could not set up console protection:', e);
    }
    
    // 4. Object property access protection
    setupObjectAccessProtection();
  }
}

/**
 * Creates a safe property accessor that handles SES lockdown issues
 */
export function safePropertyAccess<T, K extends keyof T>(
  obj: T | null | undefined,
  property: K,
  defaultValue?: T[K]
): T[K] | typeof defaultValue {
  if (!obj) return defaultValue as T[K];
  
  try {
    const value = obj[property];
    return value !== undefined ? value : defaultValue as T[K];
  } catch (e) {
    console.warn(`Safe property access failed for property "${String(property)}":`, e);
    return defaultValue as T[K];
  }
}

/**
 * Creates a safe method caller that handles SES lockdown issues
 */
export function safeMethodCall<T, K extends keyof T>(
  obj: T | null | undefined,
  method: K,
  ...args: T[K] extends (...args: any[]) => any ? Parameters<T[K]> : never[]
): T[K] extends (...args: any[]) => infer R ? R | undefined : undefined {
  if (!obj) return undefined;
  
  try {
    const methodFn = obj[method];
    if (typeof methodFn === 'function') {
      return (methodFn as Function).apply(obj, args);
    }
  } catch (e) {
    console.warn(`Safe method call failed for method "${String(method)}":`, e);
  }
  
  return undefined;
}

/**
 * Sets up protection for object property access
 */
function setupObjectAccessProtection(): void {
  // Override Object.defineProperty to handle SES conflicts
  const originalDefineProperty = Object.defineProperty;
  
  try {
    Object.defineProperty = function(obj: any, prop: string | symbol, descriptor: PropertyDescriptor) {
      try {
        return originalDefineProperty.call(this, obj, prop, descriptor);
      } catch (e) {
        console.warn('Object.defineProperty intercepted SES conflict:', e);
        // Return the object to prevent crashes
        return obj;
      }
    };
  } catch (e) {
    // If we can't override Object.defineProperty, SES is likely very strict
    console.warn('Could not set up Object.defineProperty protection:', e);
  }
}

/**
 * Wraps a function with SES-safe error handling
 */
export function sesSafeWrapper<T extends (...args: any[]) => any>(
  fn: T,
  fallbackValue?: ReturnType<T>
): T {
  return ((...args: Parameters<T>) => {
    try {
      return fn(...args);
    } catch (e) {
      if (e && typeof e === 'object' && 'message' in e && 
          typeof e.message === 'string' && e.message.includes('SES')) {
        console.warn('SES-related error caught in wrapper:', e.message);
        return fallbackValue;
      }
      // Re-throw non-SES errors
      throw e;
    }
  }) as T;
}

/**
 * Initialize SES compatibility on module load
 */
if (typeof window !== 'undefined') {
  // Set up compatibility measures as early as possible
  setupSESCompatibility();
}
