"use client";

import { LoaderCircle, Lock, Minus, Plus } from "lucide-react";
import { useFormStatus } from "react-dom";

import { removeFromCart, setQuantity, startCheckout } from "@/app/cart/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Interactive cart controls. Each is a plain <form> posting to a Server
// Action (works without JS); useFormStatus adds pending states on top. They
// send only product IDs and quantities; the server clamps and reprices.

/** − qty + stepper. The clicked button's name/value is the new quantity. */
export function QuantityStepper({
  productId,
  productName,
  quantity,
  max,
}: {
  productId: number;
  productName: string;
  quantity: number;
  max: number;
}) {
  return (
    <form action={setQuantity}>
      <input type="hidden" name="productId" value={productId} />
      <StepperInner productName={productName} quantity={quantity} max={max} />
    </form>
  );
}

function StepperInner({
  productName,
  quantity,
  max,
}: {
  productName: string;
  quantity: number;
  max: number;
}) {
  const { pending } = useFormStatus();
  const stepClass =
    "flex size-9 items-center justify-center transition-colors hover:bg-surface disabled:pointer-events-none disabled:opacity-30";
  return (
    <div
      className={cn(
        "inline-flex items-center border border-border-strong",
        pending && "opacity-60",
      )}
      aria-busy={pending}
    >
      <button
        type="submit"
        name="quantity"
        value={quantity - 1}
        disabled={pending || quantity <= 1}
        aria-label={`Decrease quantity of ${productName}`}
        className={stepClass}
      >
        <Minus className="size-3.5" strokeWidth={1.25} aria-hidden />
      </button>
      <output
        aria-live="polite"
        aria-label={`Quantity of ${productName}`}
        className="w-8 text-center type-price"
      >
        {quantity}
      </output>
      <button
        type="submit"
        name="quantity"
        value={quantity + 1}
        disabled={pending || quantity >= max}
        aria-label={`Increase quantity of ${productName}`}
        className={stepClass}
      >
        <Plus className="size-3.5" strokeWidth={1.25} aria-hidden />
      </button>
    </div>
  );
}

/** Text-button that sets a fixed quantity, e.g. "Reduce to 2". */
export function SetQuantityButton({
  productId,
  quantity,
  children,
}: {
  productId: number;
  quantity: number;
  children: string;
}) {
  return (
    <form action={setQuantity}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value={quantity} />
      <LinkSubmit>{children}</LinkSubmit>
    </form>
  );
}

export function RemoveButton({
  productId,
  productName,
}: {
  productId: number;
  productName: string;
}) {
  return (
    <form action={removeFromCart}>
      <input type="hidden" name="productId" value={productId} />
      <LinkSubmit label={`Remove ${productName} from bag`}>Remove</LinkSubmit>
    </form>
  );
}

function LinkSubmit({ children, label }: { children: string; label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={label}
      className="type-label text-muted link disabled:opacity-50"
    >
      {pending ? "Updating…" : children}
    </button>
  );
}

/**
 * Starts checkout: reserves stock and redirects to Stripe. Stays pending
 * until the browser leaves for the Stripe page.
 */
export function CheckoutButton({ disabled }: { disabled: boolean }) {
  return (
    <form action={startCheckout}>
      <CheckoutSubmit disabled={disabled} />
    </form>
  );
}

function CheckoutSubmit({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      className="w-full"
      disabled={disabled || pending}
      aria-disabled={disabled || pending}
    >
      {pending ? (
        <>
          <LoaderCircle
            className="size-4 animate-spin"
            strokeWidth={1.25}
            aria-hidden
          />
          Securing your items…
        </>
      ) : (
        <>
          <Lock className="size-3.5" strokeWidth={1.25} aria-hidden />
          Checkout
        </>
      )}
    </Button>
  );
}
