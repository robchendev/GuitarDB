import { UserDirectory } from '@/features/users/components/user-directory';

export default function VerificationManagerRoute() {
  return (
    <UserDirectory
      title="Verification Manager"
      userPath="/admin/verifications"
    />
  );
}
