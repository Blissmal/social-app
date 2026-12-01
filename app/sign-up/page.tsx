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
import { signUp } from "@/lib/auth-client";

export default function SignUpPage() {
  const router = useRouter();
  const showToast = useToast();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || password.length < 8) {
      showToast({
        body: "Please enter name, email, and a password of at least 8 characters.",
        uniqueID: "sign-up-val",
      });
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await signUp.email({
        email: email.trim(),
        password,
        name: name.trim(),
        ...(username.trim() ? { username: username.trim() } : {}),
      } as Parameters<typeof signUp.email>[0]);
      if (error) {
        showToast({
          body: error.message || "Could not create account",
          uniqueID: "sign-up-err",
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
                  <Heading level={1}>Create your account</Heading>
                  <Text color="secondary" size="sm">
                    Join Socially to share posts and chat in real time
                  </Text>
                </VStack>

                <TextInput
                  label="Full Name"
                  value={name}
                  onChange={setName}
                  placeholder="Bethuel Maluti"
                  isRequired
                />
                <TextInput
                  label="Username"
                  value={username}
                  onChange={setUsername}
                  placeholder="bethuel"
                  isOptional
                />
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
                  placeholder="At least 8 characters"
                  isRequired
                />

                <Button
                  label={isLoading ? "Creating account..." : "Sign Up"}
                  variant="primary"
                  isLoading={isLoading}
                  onClick={handleSubmit}
                  width="100%"
                />

                <HStack justify="between" align="center">
                  <Text color="secondary" size="sm">
                    Already have an account?
                  </Text>
                  <Button
                    label="Sign in"
                    href="/sign-in"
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
