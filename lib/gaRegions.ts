/** Groups Google Analytics countries into the markets CloudGen targets. */

export const GA_REGIONS = ["APAC", "EMEA", "United States", "Canada", "Other"] as const;
export type GaRegion = (typeof GA_REGIONS)[number];

const codes = (list: string) => new Set(list.split(/\s+/).filter(Boolean));

const APAC = codes(`
  AF BD BT IN MV NP PK LK BN KH ID LA MY MM PH SG TH TL VN
  CN HK JP KP KR MN MO TW KZ KG TJ TM UZ
  AU NZ FJ PG SB VU WS TO KI FM MH NR PW TV NC PF GU AS MP CK NU WF TK PN NF CX CC
`);

const EMEA = codes(`
  AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU
  MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA FO GI GG IM JE AX SJ
  AE AM AZ BH GE IL IQ IR JO KW LB OM PS QA SA SY TR YE
  DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY
  MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW EH RE YT SH
`);

const US = codes("US PR VI");

export function gaRegion(countryId: string): GaRegion {
  const id = countryId.toUpperCase();
  if (US.has(id)) return "United States";
  if (id === "CA") return "Canada";
  if (APAC.has(id)) return "APAC";
  if (EMEA.has(id)) return "EMEA";
  return "Other";
}

export type GaRegionGroup = {
  region: GaRegion;
  total: number;
  countries: { label: string; value: number }[];
};

/** Country rows carry their region in `extra`. */
export function groupGaCountries(
  rows: { label: string; value: number; extra?: string }[],
): GaRegionGroup[] {
  return GA_REGIONS.map((region) => {
    const countries = rows.filter((row) => (row.extra || "Other") === region);
    return {
      region,
      total: countries.reduce((sum, row) => sum + row.value, 0),
      countries,
    };
  }).filter((group) => group.countries.length > 0);
}

export function gaRegionLine(group: GaRegionGroup) {
  return `${group.region} (${group.total}): ${group.countries
    .map((row) => `${row.label} ${row.value}`)
    .join(", ")}`;
}
