"use client";

import { useUser } from "@/components/providers/UserProvider";
import { GuestComparatorView } from "@/components/comparar/GuestComparatorView";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface ComparatorSectionProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialProducts: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  totalProducts: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  categories: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  retails: any;
}

function ComparatorSection({ initialProducts, totalProducts, categories, retails }: ComparatorSectionProps) {
  const user = useUser();
  const allowCustomCategories = user?.role === "Admin";

  if (!initialProducts) {
    return <div>Cargando...</div>;
  }

  return (
    <GuestComparatorView
      initialProducts={initialProducts}
      totalProducts={totalProducts}
      categories={categories}
      retails={retails}
      allowCustomCategories={allowCustomCategories}
    />
  );
}

export default ComparatorSection;
