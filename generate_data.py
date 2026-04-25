import random
from datetime import datetime, timedelta

users = [
    ("12345678", "Ahmed Ben ali", "MET-001"),
    ("87654321", "Samir Brahimi", "MET-002"),
    ("55443322", "Zinedine Zidane", "MET-003"),
    ("99887766", "Karim Bazzouri", "MET-004")
]

start_date = datetime(2026, 2, 1)
end_date = datetime(2026, 4, 14)

headers = "CustomerNumber,CustomerName,MeterNumber,ServiceType,Date,Value\n"

with open("sample_data.csv", "w", encoding="utf-8") as f:
    f.write(headers)
    current_date = start_date
    while current_date <= end_date:
        date_str = current_date.strftime("%d/%m/%Y")
        for cust_num, name, meter_num in users:
            # Electricity reading
            elec_val = round(random.uniform(8.5, 18.2), 1)
            f.write(f"{cust_num},{name},{meter_num},electricity,{date_str},{elec_val}\n")
            
            # Gas reading
            gas_val = round(random.uniform(10.2, 25.5), 1)
            f.write(f"{cust_num},{name},{meter_num},gas,{date_str},{gas_val}\n")
            
        current_date += timedelta(days=1)

print("Generated sample_data.csv with daily readings from Feb 1 to Apr 14.")
