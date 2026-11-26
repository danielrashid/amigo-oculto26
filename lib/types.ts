export type Group = "adults" | "children";

export type Config = {
  adults: string[];
  children: string[];
  drawn: boolean;
};

export type Claim = {
  name: string;
  email: string;
  claimedAt: string;
};

export type PublicParticipant = {
  name: string;
  claimed: boolean;
};

export type PublicState = {
  adults: PublicParticipant[];
  children: PublicParticipant[];
  drawn: boolean;
};
