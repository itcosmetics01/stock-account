import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { updateProduct } from "@/service/products/updateProduct";

/** Hides a product from lists and pickers (`archived: true`), or brings it back. History stays. */
export const archiveProduct = ({ id, archived }: { id: string; archived: boolean }) =>
  updateProduct({ id, input: { archived } });

/** The caller shows its own toast ("Product archived · Undo"). */
export const useArchiveProduct = () =>
  useMutation({
    mutationFn: archiveProduct,
    meta: {
      invalidates: [QUERY_KEYS.products.all, QUERY_KEYS.summary.all],
      successToast: false,
    },
  });
