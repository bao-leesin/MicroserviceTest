import React, { useState, useEffect } from "react";
import {
  useMutation,
  useQueryClient,
  UseMutationResult,
} from "@tanstack/react-query";
import { Button, Form, Input, Typography, Alert } from "antd";
import { useNavigate } from "react-router-dom";
import { useAuth, useUser } from "@/hooks/authHook";
import { encryptString } from "@/utils/hashHelper";
import { authApi } from "@/apis/auth";

const { Title } = Typography;

type LoginPayload = { id: string; password: string };
type LoginResponse = { token: string };

type LoginError = { response?: { data?: { message?: string } } };

function useLogin(): UseMutationResult<
  LoginResponse,
  LoginError,
  LoginPayload,
  unknown
> {
  const { login } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation<LoginResponse, LoginError, LoginPayload>({
    mutationFn: async (data) => {
      const { userId, password } = data;
      const hashedPassword = encryptString(password);
      const res = await authApi.login({ userId, password: hashedPassword });
      return { token: res.data.token || res.data.accessToken || "" };
    },
    onSuccess: (data) => {
      const token = data?.token || "";
      login(token);
      queryClient.invalidateQueries({ queryKey: ["userInfo"] });
      navigate("/user", { replace: true });
      

    },
  });
}

export default function Login() {
  const [form] = Form.useForm();
  const [error, setError] = useState<string | null>(null);
  const { data: user, isSuccess } = useUser();
  const loginMutation = useLogin();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSuccess && user) {
      navigate("/user", { replace: true });
    }
  }, [isSuccess, user, navigate]);

  const onFinish = (values: LoginPayload) => {
    setError(null);
    loginMutation.mutate(values, {
      onError: (err) => {
        setError(err?.response?.data?.message || "Đăng nhập thất bại");
      },
    });
  };

  return (
    <div
      style={{
        maxWidth: 360,
        margin: "80px auto",
        padding: 24,
        boxShadow: "0 2px 8px #f0f1f2",
        borderRadius: 8,
      }}
    >
      <Title level={3} style={{ textAlign: "center" }}>
        Đăng nhập
      </Title>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item
          name="userId"
          label="Tên đăng nhập"
          rules={[{ required: true, message: "Vui lòng nhập tên đăng nhập" }]}
        >
          <Input autoFocus />
        </Form.Item>
        <Form.Item
          name="password"
          label="Mật khẩu"
          rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}
        >
          <Input.Password />
        </Form.Item>
        {error && (
          <Alert type="error" message={error} style={{ marginBottom: 16 }} />
        )}
        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            block
            loading={loginMutation.status === "pending"}
          >
            Đăng nhập
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
