import { Status } from "@/common/constants";
import { useUser, useAuth } from "@/hooks/authHook";
import { User } from "@/models/user";
import { Function, FunctionType } from "@/models/function";
import { GroupFunction } from "@/models/group";
import { Menu } from "antd";
import React, { Suspense, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { data: user, isLoading } = useUser() as { data: User | undefined, isLoading: boolean };
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [menuItems, setMenuItems] = React.useState([
    { key: '/user', label: 'Người dùng' },
    { key: '/partner', label: 'Đối tác' },
    { key: '/product', label: 'Sản phẩm' },
    { key: '/order', label: 'Đơn hàng' },
    { key: '/group', label: 'Nhóm' },
    { key: '/function', label: 'Quyền' },
    { key: '/category', label: 'Chuyên mục' },
  ]);

  useEffect(() => {
    if (!isLoading && !user && location.pathname !== "/login") {
      navigate("/login", { replace: true });
    }
    if (isLoading || !user || !user.group?.functions) return;
    
    const groupFunctions = user.group.functions as GroupFunction[];
    const functions = groupFunctions
      .map((gf: GroupFunction) => gf.function)
      .filter((func: Function | undefined): func is Function => 
        func !== undefined && 
        func.type === FunctionType.Type1 && 
        func.status === Status.Active
      )
      .sort((a: Function, b: Function) => a.order - b.order)
      .map((item: Function) => ({
        key: item.route || '',
        label: item.name || '',
      }));
    
    setMenuItems(functions);
  }, [isLoading, user, location.pathname, navigate]);

  if (isLoading) return <div>Loading...</div>;
  return (
    <div className="app-layout">
      <header className="app-header" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 1000, width: "100%", background: "#fff", boxShadow: "0 2px 8px #f0f1f2" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 24px" , marginTop: "24px" }}>
          <h1 style={{ textAlign: "left", flex: 1, fontSize: 28, fontWeight: 700, color: "#1677ff", margin: 0 }}>
            MediaHub CMS
          </h1>
          {user && (
            <button
              onClick={logout}
              style={{
                marginLeft: 16,
                padding: "8px 20px",
                background: "#ff4d4f",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                fontWeight: 500,
                fontSize: 16,
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(255,77,79,0.12)",
                transition: "background 0.2s",
              }}
              onMouseOver={e => (e.currentTarget.style.background = "#d9363e")}
              onMouseOut={e => (e.currentTarget.style.background = "#ff4d4f")}
            >
              Đăng xuất
            </button>
          )}
        </div>
        <Menu
          mode="horizontal"
          selectedKeys={[
            menuItems.find((item) => location.pathname.startsWith(item.key))
              ?.key || "/",
          ]}
          style={{ marginTop: 16, marginBottom: 16 }}
          items={menuItems.map((item) => ({
            key: item.key,
            label: <Link to={item.key}>{item.label}</Link>,
          }))}
        />
      </header>
      <main className="app-main" style={{ marginTop: 140 }}>
        <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
      </main>
      <footer className="app-footer"></footer>
    </div>
  );
}

export default AppLayout;
