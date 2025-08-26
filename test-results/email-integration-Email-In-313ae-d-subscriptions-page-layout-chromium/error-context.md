# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - heading "Subtracker" [level=1] [ref=e5]
      - paragraph [ref=e6]: Subscription Management Made Simple
    - generic [ref=e7]:
      - generic [ref=e8]:
        - heading "Welcome to Subtracker" [level=1] [ref=e9]
        - paragraph [ref=e10]: Sign in to your account to manage your subscriptions
      - generic [ref=e11]:
        - generic [ref=e12]:
          - generic [ref=e13]: Email
          - textbox "Email" [ref=e14]
        - generic [ref=e15]:
          - generic [ref=e16]: Password
          - textbox "Password" [ref=e17]
        - button "Sign In" [disabled] [ref=e19]
      - generic [ref=e20]:
        - paragraph [ref=e21]:
          - text: Don't have an account?
          - link "Create account" [ref=e22] [cursor=pointer]:
            - /url: /register
        - paragraph [ref=e23]:
          - text: By signing in, you agree to our
          - link "Terms of Service" [ref=e24] [cursor=pointer]:
            - /url: /terms
          - text: and
          - link "Privacy Policy" [ref=e25] [cursor=pointer]:
            - /url: /privacy
  - alert [ref=e26]
```