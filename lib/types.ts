export type Group = "adults" | "children";

export type Config = {
  adults: string[];
  children: string[];
  drawn: boolean;
  drawnAdults: boolean;
  drawnChildren: boolean;
};

export type Claim = {
  name: string;
  email: string;
  claimedAt: string;
  suggestion?: string;
};

export type PublicParticipant = {
  name: string;
  claimed: boolean;
  suggestion?: string;
};

export type PublicState = {
  adults: PublicParticipant[];
  children: PublicParticipant[];
  drawn: boolean;
  drawnAdults: boolean;
  drawnChildren: boolean;
};
