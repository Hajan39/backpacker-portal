/** What /health?setup answers: whether a thing is set, never its value. */
export type ServerState = {
  captcha: {
    siteKey: boolean;
    /** Null when it could not be found out, here and below. */
    enforced: boolean | null;
  };
  /** From `mailState()`: "off", "verified" or what the service says. */
  mail: string;
  /** Whether the key for sending the sign-in e-mails from here is there. */
  signInMail: boolean;
  adminEmail: boolean;
  cron: boolean;
  push: boolean;
  /** Whether the server may send to the apps for phones. */
  appPush: boolean;
  boost: {
    key: "none" | "test" | "live";
    webhook: boolean;
    price: boolean;
    vat: boolean;
    onSale: boolean;
    jobsOnSale: boolean;
  };
  testAdverts: { id: string; title: string }[] | null;
  newestJob: string | null;
};

/** What the public repository shows to anybody. */
export type RepositoryState = {
  /** Numbers of the open issues. */
  issues: number[] | null;
  /** Kinds of the rules that hold for the main branch. */
  rules: string[] | null;
  backup: { state: "off" | "failed" | "done"; at: string | null } | null;
};

export type SetupState = ServerState & RepositoryState;
