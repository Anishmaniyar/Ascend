export const ROUTES = {
  learner: {
    home: "/dashboard",
    alternate: "/admin-login",
  },
  admin: {
    home: "/admin",
    alternate: "/login",
  },
};

export const COPY = {
  learner: {
    portal: "Learner portal",
    alternateLabel: "Placement cell console",
    artEyebrow: "Ascend · Learner workspace",
    artHeadline: ["Prepare once.", "Remember forever."],
    artSub:
      "Topic practice, company sheets and timed contests — carried into one calm, measurable record.",
    signin: {
      eyebrow: "Welcome back",
      title: "Pick up where you left off.",
      sub: "Sign in to keep your streak, revisit topics and carry your preparation forward.",
      submit: "Sign in",
    },
    signup: {
      eyebrow: "New account",
      title: "Create your learner account.",
      sub: "Start practising in under a minute — pick a topic, answer your first set and watch progress build.",
      submit: "Create account",
      success: "Account created. Please sign in.",
    },
    switch: {
      signin: { prompt: "New to Ascend?", action: "Create an account" },
      signup: { prompt: "Already have an account?", action: "Sign in instead" },
    },
  },
  admin: {
    portal: "Placement cell console",
    alternateLabel: "Learner sign in",
    artEyebrow: "Ascend · Placement cell console",
    artHeadline: ["Run the cell.", "See the readiness."],
    artSub:
      "Curriculum, question bank and contest operations in the same calm workspace your learners use.",
    signin: {
      eyebrow: "Placement cell console",
      title: "Sign in to your console.",
      sub: "Manage curriculum, company sheets and contests — and see how learners and cohorts are tracking.",
      submit: "Sign in to console",
    },
    signup: {
      eyebrow: "New account",
      title: "Create a learner account.",
      sub: "Learner accounts start in the learner workspace. Placement cell access is provisioned by your institution.",
      submit: "Create account",
    },
    switch: {
      signin: { prompt: "New to Ascend?", action: "Create an account" },
      signup: { prompt: "Already have an account?", action: "Sign in instead" },
    },
  },
};
