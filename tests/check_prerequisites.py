"""Audit natural 80-resident runs from diag_evolution.py, including intermediate snapshots."""
import json
import sys
from collections import Counter
from pathlib import Path


def audit(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    snaps = data["snaps"]
    if not data["complete"] or data["errors"] or not snaps or snaps[-1]["day"] != data["target"]:
        raise ValueError(f"{path} incomplete or browser error")
    previous = None
    for s in snaps:
        c, d, ledger = s["clinic"], s["daily"], s["tradeLedger"]
        checks = {
            "population": s["pop"] == 80 + s["births"] - s["deaths"] + s["newcomers"],
            "causes": sum(s["deathCauses"].values()) == s["deaths"],
            "hunger": "starvedThisYear" not in s or
                      s["starvedThisYear"] <= s["starved"] == s["deathCauses"].get("hunger", 0),
            "stocks": not (s["invalidResidents"] or s["invalidStocks"]),
            "work": not (s["duplicateMetabolism"] or d["duplicateWork"]),
            "cargo": s["cargoBalance"] and not s["conservationErrors"] and not any(s["miss"].values()),
            "receipts": ledger.get("receipts", 0) <= ledger.get("count", 0),
            "unreceived": bool(s["pending"]) or ledger.get("receipts", 0) == ledger.get("count", 0),
            "attendance": s["lessonSeats"] == sum(t["flows"].get("lessons17", 0) for t in s["industry"]),
            "clinic": s["patientsServed"] == c["treated"] <= c["assessed"] <= c["checked"],
            "supplies": c["supplyUsed"] <= c["supplyReceived"] <= c["supplyDispatch"],
            "care costs": not c["treated"] or (c["staffPay"] > 0 and c["supplyUsed"] > 0),
            "staff": not c["assessed"] or c["staffPay"] > 0,
            "queue": c["treated"] + c["expired"] + c["recoveredWithoutCare"] <= c["checked"],
            "care exposure": max(d["eligible"], d["localClinic"]) <= d["careNeeded"] <= d["residentDays"],
            "meals": 0 <= d["missedMeals"] <= d["residentDays"],
        }
        if previous:
            checks["cause totals"] = all(s["deathCauses"].get(k, 0) >= n
                                         for k, n in previous["deathCauses"].items())
            checks["time"] = previous["day"] < s["day"]
            checks["counters"] = all(previous[k] <= s[k] for k in
                                     ("births", "deaths", "newcomers", "patientsServed", "lessonSeats"))
        failures = [key for key, ok in checks.items() if not ok]
        if failures:
            raise ValueError((path, s["day"], failures))
        previous = s
    last = snaps[-1]
    actions = Counter()
    for snap in snaps:
        for town in snap["towns"]:
            actions.update(town["decisions"])
    return dict(seed=data["seed"], day=last["day"], snapshots=len(snaps),
                population=last["pop"], births=last["births"], deaths=last["deaths"],
                natural=last["births"]-last["deaths"],
                # Older reports stored the annual counter in "starved".
                immigration=last["newcomers"], starved=last["deathCauses"].get("hunger", 0),
                sampled_actions=sum(actions.values()), sampled_begging=actions["乞讨"],
                sampled_theft=actions["偷窃"], sampled_foraging=actions["觅食"],
                meal_shortfall_days=last["daily"]["missedMeals"],
                resident_days=last["daily"]["residentDays"],
                peak_overcrowded=max(s["overcrowded"] for s in snaps),
                social=last["avgSocial"], largest_country=last["largestCountry"],
                settlements=sum(t["pop"] > 0 for t in last["towns"]),
                workdays=last["daily"]["workdays"], tech=last["tech"],
                medicine=sum("medicine" in t["knowledge"] for t in last["towns"]),
                clinics=sum(t["buildings"]["clinic"] for t in last["towns"]),
                seats=last["lessonSeats"], clinic=last["clinic"], tools=last["metalTools"],
                clinic_shifts=last["daily"].get("clinicStaff", {}).get("started"),
                receipts=last["tradeLedger"].get("receipts", 0), utilities=last["utilities"])


if __name__ == "__main__":
    reports = [audit(path) for path in sys.argv[1:]]
    if len({r["seed"] for r in reports}) < 2:
        raise SystemExit("Supply at least two distinct seeds")
    print(json.dumps(reports, indent=2))
    # Keep accounting integrity separate from evidence of natural emergence.
    for key in ("natural", "seats", "tools", "receipts"):
        print(key, [r["seed"] for r in reports if r[key] > 0])
    print("completed care", [r["seed"] for r in reports if r["clinic"]["treated"]])
