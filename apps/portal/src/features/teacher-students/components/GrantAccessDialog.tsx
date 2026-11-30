import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  ConfirmDialog,
  Dialog,
  RadioGroup,
  SearchField,
  Stack,
  Text,
  Textarea,
  useToast,
} from "@noldg/ui";
import { listTeacherProducts } from "@noldg/api/endpoints/catalog";
import { createTeacherStudentGrant } from "@noldg/api/endpoints/teacher-students";
import { AppError } from "@noldg/api/errors";
import { TEACHER_STUDENTS_QUERY_KEYS } from "../teacher-students-query-keys";

const MIN_REASON_LENGTH = 3;

const GRANT_ERROR_KEYS = {
  GRANT_ALREADY_EXISTS: "grantDialog.errors.alreadyExists",
  PRODUCT_NOT_OWNED_BY_TEACHER: "grantDialog.errors.notOwned",
  STUDENT_NOT_FOUND: "grantDialog.errors.studentNotFound",
} as const;

type GrantErrorKey =
  (typeof GRANT_ERROR_KEYS)[keyof typeof GRANT_ERROR_KEYS] | "grantDialog.errors.generic";

function resolveGrantErrorKey(error: unknown): GrantErrorKey {
  if (error instanceof AppError && error.code in GRANT_ERROR_KEYS) {
    return GRANT_ERROR_KEYS[error.code as keyof typeof GRANT_ERROR_KEYS];
  }
  return "grantDialog.errors.generic";
}

interface ProductOption {
  value: string;
  label: string;
  name: string;
}

function useOwnedProductOptions(enabled: boolean, search: string) {
  const { t } = useTranslation("teacherStudents");
  const query = useQuery({
    queryKey: TEACHER_STUDENTS_QUERY_KEYS.products,
    queryFn: ({ signal }) => listTeacherProducts(signal),
    enabled,
  });
  const term = search.trim().toLocaleLowerCase();
  const options: ProductOption[] = (query.data ?? [])
    .filter(({ product }) => product.status === "active")
    .filter(({ product }) => !term || product.name.toLocaleLowerCase().includes(term))
    .map(({ product }) => ({
      value: product.id,
      label: `${product.name} · ${t(`grantDialog.productType.${product.type}`)}`,
      name: product.name,
    }));
  return { options, isError: query.isError };
}

interface GrantFormBodyProps {
  errorKey: GrantErrorKey | null;
  productsError: boolean;
  search: string;
  onSearch: (value: string) => void;
  options: ProductOption[];
  productId: string;
  onProduct: (value: string) => void;
  reason: string;
  onReason: (value: string) => void;
  showProductError: boolean;
  showReasonError: boolean;
}

function GrantFormBody(props: GrantFormBodyProps) {
  const { t } = useTranslation("teacherStudents");
  return (
    <Stack spacing="md">
      {props.errorKey ? <Alert tone="danger">{t(props.errorKey)}</Alert> : null}
      {props.productsError ? <Alert tone="danger">{t("grantDialog.productsError")}</Alert> : null}
      <SearchField
        label={t("grantDialog.searchLabel")}
        onChange={(event) => props.onSearch(event.target.value)}
        placeholder={t("grantDialog.searchPlaceholder")}
        value={props.search}
      />
      {props.options.length === 0 ? (
        <Text tone="muted">{t("grantDialog.noProducts")}</Text>
      ) : (
        <RadioGroup
          id="grant-product"
          label={t("grantDialog.productGroupLabel")}
          onValueChange={props.onProduct}
          options={props.options.map(({ value, label }) => ({ value, label }))}
          value={props.productId}
        />
      )}
      {props.showProductError ? (
        <Text size="sm" tone="danger">
          {t("grantDialog.selectProductError")}
        </Text>
      ) : null}
      <Textarea
        hint={t("grantDialog.reasonHelper")}
        id="grant-reason"
        label={t("grantDialog.reasonLabel")}
        onChange={(event) => props.onReason(event.currentTarget.value)}
        placeholder={t("grantDialog.reasonPlaceholder")}
        required
        value={props.reason}
        {...(props.showReasonError ? { error: t("grantDialog.reasonTooShort") } : {})}
      />
    </Stack>
  );
}

export interface GrantAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  studentName: string;
}

/** Two-step dialog: pick one of the teacher's own products, give a reason, then confirm. */
export function GrantAccessDialog({
  open,
  onOpenChange,
  studentId,
  studentName,
}: GrantAccessDialogProps) {
  const { t } = useTranslation("teacherStudents");
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState("");
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { options, isError: productsError } = useOwnedProductOptions(open || confirming, search);

  const reasonValid = reason.trim().length >= MIN_REASON_LENGTH;
  const productName = options.find((option) => option.value === productId)?.name ?? productId;

  const clearForm = () => {
    setSearch("");
    setProductId("");
    setReason("");
    setSubmitted(false);
    setConfirming(false);
  };

  const mutation = useMutation({
    mutationFn: () => createTeacherStudentGrant(studentId, { productId, reason: reason.trim() }),
    onSuccess: () => {
      toast.notify({ title: t("grantDialog.successToast"), tone: "success" });
      void queryClient.invalidateQueries({
        queryKey: TEACHER_STUDENTS_QUERY_KEYS.grants(studentId),
      });
      clearForm();
      onOpenChange(false);
    },
    onError: () => {
      setConfirming(false);
      onOpenChange(true);
    },
  });

  const closeAll = () => {
    clearForm();
    mutation.reset();
    onOpenChange(false);
  };

  const onContinue = () => {
    setSubmitted(true);
    if (!productId || !reasonValid) return;
    mutation.reset();
    onOpenChange(false);
    setConfirming(true);
  };

  return (
    <>
      <Dialog
        closeLabel={t("common.close")}
        description={t("grantDialog.description", { student: studentName })}
        footer={
          <>
            <Button onClick={closeAll} variant="secondary">
              {t("common.cancel")}
            </Button>
            <Button onClick={onContinue}>{t("grantDialog.continueAction")}</Button>
          </>
        }
        onOpenChange={(next) => (next ? onOpenChange(true) : closeAll())}
        open={open}
        title={t("grantDialog.title")}
      >
        <GrantFormBody
          errorKey={mutation.isError ? resolveGrantErrorKey(mutation.error) : null}
          onProduct={setProductId}
          onReason={setReason}
          onSearch={setSearch}
          options={options}
          productId={productId}
          productsError={productsError}
          reason={reason}
          search={search}
          showProductError={submitted && !productId}
          showReasonError={submitted && !reasonValid}
        />
      </Dialog>
      <ConfirmDialog
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
        confirmLabel={t("grantDialog.confirmAction")}
        description={t("grantDialog.confirmBody", {
          student: studentName,
          product: productName,
          reason: reason.trim(),
        })}
        onConfirm={() => mutation.mutate()}
        onOpenChange={(next) => {
          setConfirming(next);
          if (!next && !mutation.isPending) onOpenChange(true);
        }}
        open={confirming}
        title={t("grantDialog.confirmTitle")}
      />
    </>
  );
}
