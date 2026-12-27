# Kuna Wealth

As a senior software architect specialized in vibe coding, I have synthesized our entire strategic conversation and the financial principles from the sources (SMART goals, 50/30/20 rule, FIRE movement, and emergency funds [1-5]) into a single, comprehensive prompt.




You can copy and paste the following block directly into **Lovable.dev**:




***




**Build me a** comprehensive personal and household financial management application named **"Kuna Finance"** (Kuna means "there is" in Swahili, symbolizing abundance). 




### 1. CONTEXT & VISION
Kuna Finance is a mobile-first financial tracking solution specifically designed for the **CEMAC region market (Central Africa)**. It solves the problem of "invisible leaks" in personal budgets by helping users transition from manual, reactive tracking to proactive wealth building. It implements the **FIRE (Financial Independence, Retire Early) framework** and the **50/30/20 rule** (50% Needs, 30% Desires, 20% Savings/Investment) to transform salaries into long-term security [1, 5, 6].




### 2. MVP FEATURES
**Must-Have (Priority 1):**
*   **Multi-Account Management:** Support for Cash, Bank accounts, and local Mobile Money (MTN MoMo, Orange Money, Airtel Money) [7].
*   **Proactive Transaction Logging:** Add income and expenses with amount, category, and source account.
*   **FCFA Optimized UI:** No decimals, space as thousands separator (e.g., 10 000 XAF).
*   **50/30/20 Budgeting:** Automatic classification of expenses into "Essential/Fixed", "Variable/Desires", and "Savings/Investment" nature [8].
*   **Emergency Fund Tracker:** A dedicated module to build a "Security Mattress" equivalent to 3 to 6 months of expenses [4, 9].
*   **SMART Goal Setting:** Create financial goals that are Specific, Measurable, Achievable, Relevant, and Time-bound [2, 10].




**Nice-to-Have (Priority 2):**
*   **SMS Transaction Simulation:** A feature to simulate or paste Mobile Money SMS alerts for automatic parsing.
*   **Solidarity Tracker:** A specific "Family Charge" category to limit social pressure on personal savings.
*   **Tontine Management:** Track contributions and "pots" received in traditional saving circles.
*   **Compound Interest Visualizer:** An "Effect Boule de Neige" chart showing the growth of the 20% monthly savings over 10-20 years [11, 12].




### 3. DATA MODEL
*   **Households:** id, name, currency (default XAF), savings_target_ratio.
*   **Users:** id, household_id, full_name, role (Admin/Member).
*   **Accounts:** id, household_id, name, type (Bank, Mobile Money, Cash, Tontine), balance.
*   **Categories:** id, name, type (Income/Expense), nature (Essential, Desire, Savings/Investment).
*   **Transactions:** id, user_id, account_id, category_id, amount (integer), label, status (Planned/Realized), date, sms_reference (unique).
*   **Budgets:** id, household_id, category_id, month, year, amount_limit.
*   **Goals:** id, household_id, name, target_amount, current_amount, deadline.




### 4. SCREENS & NAVIGATION
*   **Navigation:** Bottom Tab Bar (Dashboard, Transactions, Budget, Goals).
*   **Dashboard:** Displays Net Worth (total balance), "Reste à vivre" (daily spending allowance), a Donut chart of the 50/30/20 breakdown, and a Bar chart showing 6 months of Income vs Expenses.
*   **Transactions Screen:** A searchable list of all movements with a Floating Action Button (FAB) to add a new transaction.
*   **Budget Screen:** "Planned vs. Actual" comparison by category with progress bars.
*   **Goals Screen:** Visual progress of the Emergency Fund and specific projects (e.g., Land purchase, Education).
*   **Onboarding:** A flow to define monthly income and set the 3-6 month emergency fund target.




### 5. TECHNICAL STACK
*   **Frontend:** React, TypeScript, Tailwind CSS.
*   **UI Components:** shadcn/ui (using clean, accessible components).
*   **Backend:** Supabase (PostgreSQL, Auth, RLS policies).
*   **Charts:** Recharts (Donut for categories, Bar for cashflow).
*   **Icons:** Lucide React.




### 6. DESIGN & UX
*   **Style:** Modern, premium, mobile-first, and high-trust.
*   **Palette:** "Growth Emerald" (#059669) as primary color, "African Gold" (#D4AF37) for highlights/achievements, and "Deep Slate" (#1E293B) for professional text/headers.
*   **UX:** Use "Optimistic Updates" for adding transactions to ensure the app feels instant even on slower networks.




### 7. SPECIFIC BUSINESS RULES
*   **Pay Yourself First:** When income is added, prompt the user to immediately allocate 20% to the "Savings" or "Emergency Fund" goal [6, 13, 14].
*   **Nature Classification:** Logements, Assurances, and Impôts are automatically "Fixed/Essential". Restaurants and Loisirs are "Occasional/Desires" [8].
*   **Currency:** Display all amounts with the suffix "XAF" and ensure no decimal points are used.
*   **Mobile Money Parsing:** If a string is pasted in the "Note" field that looks like a MoMo SMS, try to extract the amount and reference.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://kuna-cash-flow.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/307aadcf-cfbd-4580-a53d-ac9c3ff6269f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
