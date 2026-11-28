import ForgetPasswordForm from "./ForgetPasswordForm";

export default async function ForgetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <ForgetPasswordForm hasInvalidLink={error === "recovery-link"} />;
}
