"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layout, LayoutContent, VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { signIn } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const showToast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) return;
    setIsLoading(true);
    try {
      const { error } = await signIn.email({
        email: email.trim(),
        password,
      });
      if (error) {
        showToast({
          body: error.message || "Invalid email or password",
          uniqueID: "sign-in-err",
        });
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={4} style={{ maxWidth: 420, marginInline: "auto" }}>
            <Card variant="default" padding={6}>
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading level={1}>Welcome back</Heading>
                  <Text color="secondary" size="sm">
                    Sign in to your Socially account
                  </Text>
                </VStack>

                <TextInput
                  type="email"
                  label="Email"
                  value={email}
                  onChange={setEmail}
                  placeholder="you@example.com"
                  isRequired
                />
                <TextInput
                  type="password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  onEnter={handleSubmit}
                  placeholder="Enter your password"
                  isRequired
                />

                <Button
                  label={isLoading ? "Signing in..." : "Sign In"}
                  variant="primary"
                  isLoading={isLoading}
                  onClick={handleSubmit}
                  width="100%"
                />

                <HStack justify="between" align="center">
                  <Text color="secondary" size="sm">
                    New here?
                  </Text>
                  <Button
                    label="Create account"
                    href="/sign-up"
                    as={Link}
                    variant="ghost"
                    size="sm"
                  />
                </HStack>
              </VStack>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
