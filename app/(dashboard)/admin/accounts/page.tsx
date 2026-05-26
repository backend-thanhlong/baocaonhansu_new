import { getAccounts } from "@/actions/account";
import { AccountTable } from "@/components/admin/account-table";

export const metadata = {
  title: "Quản lý tài khoản | Admin",
};

export default async function AdminAccountsPage() {
  const accounts = await getAccounts();

  return (
    <div className="space-y-6">
      <AccountTable accounts={accounts} />
    </div>
  );
}
