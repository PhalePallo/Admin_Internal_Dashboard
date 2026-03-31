export const PASSWORD_REQUIREMENTS_MESSAGE =
  "Use at least 8 characters with uppercase, lowercase, a number, and a special character.";

export const PASSWORD_REQUIREMENTS = [
  {
    label: "At least 8 characters",
    test: (value: string) => value.length >= 8,
  },
  {
    label: "One uppercase letter",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "One lowercase letter",
    test: (value: string) => /[a-z]/.test(value),
  },
  {
    label: "One number",
    test: (value: string) => /\d/.test(value),
  },
  {
    label: "One special character",
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

export function getPasswordChecks(password: string) {
  return PASSWORD_REQUIREMENTS.map((requirement) => ({
    label: requirement.label,
    passed: requirement.test(password),
  }));
}

export function meetsPasswordRequirements(password: string) {
  return getPasswordChecks(password).every((requirement) => requirement.passed);
}

export function getPasswordStrength(password: string) {
  const matchedRequirementCount = getPasswordChecks(password).filter(
    (requirement) => requirement.passed
  ).length;

  if (!password) {
    return {
      label: "Add a password",
      className: "bg-slate-100 text-slate-500 border-slate-200",
    };
  }

  if (matchedRequirementCount === PASSWORD_REQUIREMENTS.length) {
    return {
      label: "Strong password",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }

  if (matchedRequirementCount >= 3) {
    return {
      label: "Almost there",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    };
  }

  return {
    label: "Weak password",
    className: "bg-red-50 text-red-700 border-red-200",
  };
}
