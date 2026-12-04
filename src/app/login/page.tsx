import { AuthLayout } from "@/components/auth-layout";
import { LoginForm } from "./login-form";
export default function LoginPage() {
  return <AuthLayout title="ยินดีต้อนรับกลับ" description="เข้าสู่ระบบเพื่อจัดการงานและดูข้อมูลของคุณ"><LoginForm/></AuthLayout>;
}
