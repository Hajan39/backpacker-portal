import * as React from "react";
import { createContext, useContext, useEffect } from "react";

export interface MarketContextProps {}

export const MarketContext = createContext<MarketContextProps>(undefined!);

const MarketContextProvider: React.FunctionComponent<
  React.PropsWithChildren
> = (props) => {
  useEffect(() => {}, []);
  return (
    <MarketContext.Provider value={{}}>{props.children}</MarketContext.Provider>
  );
};

export const useMarketContext = () => useContext(MarketContext);

export default MarketContextProvider;
