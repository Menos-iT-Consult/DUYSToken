import countries from "i18n-iso-countries";
import englishLocale from "i18n-iso-countries/langs/en.json";

countries.registerLocale(englishLocale);

export const ISO_COUNTRIES = Object.entries(countries.getNames("en"))
  .map(([code, name]) => ({ code, name }))
  .sort((left, right) => left.name.localeCompare(right.name));

export type IsoCountryCode = (typeof ISO_COUNTRIES)[number]["code"];
