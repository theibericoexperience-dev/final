import { notFound } from 'next/navigation';

export default function OrdersPanelPage() {
  // /panel/orders is no longer a public route.
  // Orders live inside /panel as a section.
  return notFound();
}

