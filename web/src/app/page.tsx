import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';

export default async function HomePage(): Promise<never> {
  const user = await getAuthUser();
  if (user) {
    redirect(ROUTES.dashboard);
  } else {
    redirect(ROUTES.login);
  }
}
