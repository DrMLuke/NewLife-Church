
"use strict";

const accountsList = document.getElementById("pending-accounts");
const accountsStatus = document.getElementById("accounts-status");
const refreshAccounts = document.getElementById("refresh-accounts");

let accountsToken = "";

async function readResponse(response) {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "The action failed.");
  }

  return result;
}

async function loadAccounts() {
  refreshAccounts.disabled = true;
  accountsList.replaceChildren();
  accountsStatus.textContent = "Loading pending accounts…";

  try {
    const session = await readResponse(
      await fetch("/admin/session", { cache: "no-store" })
    );

    if (!session.signedIn) {
      window.location.replace("admin-login.html");
      return;
    }

    accountsToken = session.csrfToken;

    const result = await readResponse(
      await fetch("/admin/accounts", { cache: "no-store" })
    );

    accountsStatus.textContent = result.accounts.length
      ? "Check each username before approving."
      : "No accounts are awaiting approval.";

    for (const account of result.accounts) {
      const card = document.createElement("section");
      const heading = document.createElement("h2");
      heading.textContent = account.username;
      card.append(heading);

      for (const status of ["approved", "rejected"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = status === "approved" ? "Approve" : "Reject";

        button.addEventListener("click", async () => {
          const action = status === "approved" ? "Approve" : "Reject";

          if (!window.confirm(`${action} account "${account.username}"?`)) {
            return;
          }

          const buttons = card.querySelectorAll("button");
          buttons.forEach(item => { item.disabled = true; });

          try {
            await readResponse(
              await fetch(`/admin/accounts/${account.id}`, {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                  "X-CSRF-Token": accountsToken
                },
                body: JSON.stringify({ status })
              })
            );

            await loadAccounts();
          } catch (error) {
            accountsStatus.textContent = error.message;
            buttons.forEach(item => { item.disabled = false; });
          }
        });

        card.append(button);
      }

      accountsList.append(card);
    }
  } catch (error) {
    accountsStatus.textContent = error.message;
  } finally {
    refreshAccounts.disabled = false;
  }
}

refreshAccounts.addEventListener("click", loadAccounts);
loadAccounts();