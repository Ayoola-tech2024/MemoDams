import { redirect } from 'next/navigation';

export default function VerifySecurityQuestionRedirect() {
  redirect('/dashboard');
}
