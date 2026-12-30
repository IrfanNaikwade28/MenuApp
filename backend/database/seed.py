import json
from datetime import datetime, timedelta, timezone

from database.db import SessionLocal, init_db
from database.models import (
    Business,
    BusinessReview,
    MenuItem,
    MenuSection,
    OwnerUser,
)


def _add_if_missing(db, model, pk_field, rows):
    """Insert rows only when their primary key is not already in the table."""
    existing = {val for (val,) in db.query(getattr(model, pk_field)).all()}
    to_add = [row for row in rows if getattr(row, pk_field) not in existing]
    if to_add:
        db.add_all(to_add)
    return len(to_add)


def seed_database():
    """Insert demo data (with Pune, Maharashtra coordinates) if missing."""
    init_db()
    db = SessionLocal()

    try:
        # 1. Sample Owners (o_user)
        owners = [
            OwnerUser(o_uid="owner_1", first_name="Raj", middel_name="K", last_name="Sharma", email="hello@chingari.com", contact="9876543210", whatsapp="9876543210", business_uid="biz_1"),
            OwnerUser(o_uid="owner_2", first_name="Riya", middel_name="S", last_name="Patel", email="hello@bombon.com", contact="9988776655", whatsapp="9988776655", business_uid="biz_2"),
            OwnerUser(o_uid="owner_3", first_name="Amit", middel_name="P", last_name="Kulkarni", email="info@ayodhyaveg.com", contact="9765432100", whatsapp="9765432100", business_uid="biz_3"),
            OwnerUser(o_uid="owner_4", first_name="Neha", middel_name="M", last_name="Joshi", email="contact@artisanbakery.com", contact="9123456789", whatsapp="9123456789", business_uid="biz_4"),
            OwnerUser(o_uid="owner_5", first_name="Suresh", middel_name="V", last_name="Rao", email="hello@vaishalipune.com", contact="9822011223", whatsapp="9822011223", business_uid="biz_5"),
            OwnerUser(o_uid="owner_6", first_name="Farhan", middel_name="H", last_name="Irani", email="contact@goodluckcafe.com", contact="9822033445", whatsapp="9822033445", business_uid="biz_6"),
            OwnerUser(o_uid="owner_7", first_name="Rustom", middel_name="D", last_name="Kayani", email="orders@kayanibakery.com", contact="9822055667", whatsapp="9822055667", business_uid="biz_7"),
            OwnerUser(o_uid="owner_8", first_name="Meera", middel_name="R", last_name="Deshmukh", email="hello@malakaspice.com", contact="9822077889", whatsapp="9822077889", business_uid="biz_8"),
            OwnerUser(o_uid="owner_9", first_name="Zoya", middel_name="A", last_name="Shaikh", email="hi@iranicafepune.com", contact="9822099001", whatsapp="9822099001", business_uid="biz_9"),
            OwnerUser(o_uid="owner_10", first_name="Prakash", middel_name="N", last_name="Apte", email="info@durvankur.com", contact="9822112233", whatsapp="9822112233", business_uid="biz_10"),
        ]
        _add_if_missing(db, OwnerUser, "o_uid", owners)

        # 2. Sample Businesses (Pune, Maharashtra coordinates)
        businesses = [
            Business(
                business_uid="biz_1",
                o_uid="owner_1",
                name="Chingari",
                type="RS",
                description="Authentic Indian & Chinese Cuisine",
                tag="North Indian,Chinese",
                lat=18.5314,
                lng=73.8745,
                open_duration={"open": "11:00 AM", "close": "11:59 PM"},
                info={
                    "slug": "chingari",
                    "address": {
                        "area": "Bund Garden Road",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411001",
                        "full": "Sheraton Grand Pune Bund Garden Hotel, Raja Bahadur Motilal Rd, Bund Garden, Sangamvadi, Pune, Maharashtra 411001",
                    },
                    "contact": {"phone": "+91 9876543210", "email": "hello@chingari.com"},
                    "legal": {"name": "Chigari", "gstNumber": "239823982939", "fssaiLicense": "9843423340221"},
                    "servesVeg": True,
                    "servesNonVeg": True,
                    "features": ["Authentic Taste Since 2015", "Valet Parking", "Family Friendly"],
                },
                images="businesses/chingari.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_2",
                o_uid="owner_2",
                name="Bombon",
                type="CF",
                description="Coffee • Desserts • Snacks",
                tag="Coffee,Fast Food,Desserts",
                lat=18.479,
                lng=73.902,
                open_duration={"open": "10:00 AM", "close": "11:00 PM"},
                info={
                    "slug": "bombon",
                    "address": {
                        "area": "NIBM Road",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411048",
                        "full": "Marvel Edge, NIBM Road, Kondhwa, Pune, Maharashtra 411048",
                    },
                    "contact": {"phone": "+91 9988776655", "email": "hello@bombon.com"},
                    "legal": {"name": "Bombon Cafe Pvt. Ltd.", "gstNumber": "27AABCB9988F1Z5", "fssaiLicense": "11524012000456"},
                    "servesVeg": True,
                    "servesNonVeg": False,
                    "features": ["Premium Coffee", "Free WiFi", "Indoor Seating"],
                },
                images="businesses/bombon.webp",
                is_open=False,
                close_reason="Closed for the day",
                is_active=True,
            ),
            Business(
                business_uid="biz_3",
                o_uid="owner_3",
                name="Ayodhya Veg",
                type="RS",
                description="Pure Veg Family Restaurant",
                tag="North Indian,South Indian,Chinese",
                lat=18.507,
                lng=73.807,
                open_duration={"open": "11:00 AM", "close": "11:30 PM"},
                info={
                    "slug": "ayodhya-veg",
                    "address": {
                        "area": "Karve Nagar",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411052",
                        "full": "Karve Nagar Main Road, Near Cummins College, Pune, Maharashtra 411052",
                    },
                    "contact": {"phone": "+91 9765432100", "email": "info@ayodhyaveg.com"},
                    "legal": {"name": "Ayodhya Veg Restaurant", "gstNumber": "27AAACA4421D1Z3", "fssaiLicense": "21524013000891"},
                    "servesVeg": True,
                    "servesNonVeg": False,
                    "features": ["Pure Veg", "Family Seating", "Parking Available"],
                },
                images="businesses/ayodhya.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_4",
                o_uid="owner_4",
                name="Artisan Bakery",
                type="BK",
                description="Fresh Bread • Cakes • Pastries",
                tag="Bakery,Desserts,Coffee",
                lat=18.536,
                lng=73.893,
                open_duration={"open": "08:00 AM", "close": "09:00 PM"},
                info={
                    "slug": "artisan-bakery",
                    "address": {
                        "area": "Koregaon Park",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411001",
                        "full": "Lane No. 7, Koregaon Park, Pune, Maharashtra 411001",
                    },
                    "contact": {"phone": "+91 9123456789", "email": "contact@artisanbakery.com"},
                    "legal": {"name": "Artisan Bakery", "gstNumber": "27AACCA7732B1Z2", "fssaiLicense": "31524014000976"},
                    "servesVeg": True,
                    "servesNonVeg": True,
                    "features": ["Freshly Baked", "Custom Cakes", "Takeaway"],
                },
                images="businesses/ayodhya.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_5",
                o_uid="owner_5",
                name="Vaishali",
                type="RS",
                description="Iconic South Indian Spot on FC Road",
                tag="South Indian,Fast Food,Coffee",
                lat=18.5196,
                lng=73.8414,
                open_duration={"open": "07:00 AM", "close": "11:00 PM"},
                info={
                    "slug": "vaishali",
                    "address": {
                        "area": "FC Road, Shivajinagar",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411004",
                        "full": "1218/1, Fergusson College Road, Shivajinagar, Pune, Maharashtra 411004",
                    },
                    "contact": {"phone": "+91 9822011223", "email": "hello@vaishalipune.com"},
                    "legal": {"name": "Vaishali Restaurant Pvt. Ltd.", "gstNumber": "27AAACV1234F1Z2", "fssaiLicense": "11524015000111"},
                    "servesVeg": True,
                    "servesNonVeg": False,
                    "features": ["Pure Veg", "Outdoor Seating", "Pune Iconic"],
                },
                images="businesses/ayodhya.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_6",
                o_uid="owner_6",
                name="Goodluck Cafe",
                type="CF",
                description="Heritage Irani Cafe • Bun Maska & Chai",
                tag="Coffee,Fast Food,Bakery",
                lat=18.5174,
                lng=73.8415,
                open_duration={"open": "07:30 AM", "close": "11:30 PM"},
                info={
                    "slug": "goodluck-cafe",
                    "address": {
                        "area": "Deccan Gymkhana",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411004",
                        "full": "Goodluck Chowk, Fergusson College Rd, Deccan Gymkhana, Pune, Maharashtra 411004",
                    },
                    "contact": {"phone": "+91 9822033445", "email": "contact@goodluckcafe.com"},
                    "legal": {"name": "Cafe Goodluck", "gstNumber": "27AAACG5678H1Z4", "fssaiLicense": "11524015000222"},
                    "servesVeg": True,
                    "servesNonVeg": True,
                    "features": ["Since 1935", "Quick Service", "Family Friendly"],
                },
                images="businesses/bombon.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_7",
                o_uid="owner_7",
                name="Kayani Bakery",
                type="BK",
                description="Famous Shrewsbury Biscuits & Cakes",
                tag="Bakery,Desserts",
                lat=18.5137,
                lng=73.8794,
                open_duration={"open": "07:30 AM", "close": "08:00 PM"},
                info={
                    "slug": "kayani-bakery",
                    "address": {
                        "area": "East Street, Camp",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411001",
                        "full": "6, Dr Coyaji Rd, East Street, Camp, Pune, Maharashtra 411001",
                    },
                    "contact": {"phone": "+91 9822055667", "email": "orders@kayanibakery.com"},
                    "legal": {"name": "Kayani Bakery", "gstNumber": "27AAACK9012J1Z6", "fssaiLicense": "11524015000333"},
                    "servesVeg": True,
                    "servesNonVeg": True,
                    "features": ["Heritage Bakery", "Freshly Baked", "Takeaway Only"],
                },
                images="businesses/chingari.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_8",
                o_uid="owner_8",
                name="Malaka Spice",
                type="RS",
                description="Southeast Asian & Chinese Flavors",
                tag="Chinese,North Indian",
                lat=18.5362,
                lng=73.8938,
                open_duration={"open": "11:30 AM", "close": "12:00 AM"},
                info={
                    "slug": "malaka-spice",
                    "address": {
                        "area": "Koregaon Park",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411001",
                        "full": "Lane 5, South Main Road, Koregaon Park, Pune, Maharashtra 411001",
                    },
                    "contact": {"phone": "+91 9822077889", "email": "hello@malakaspice.com"},
                    "legal": {"name": "Malaka Spice Hospitality", "gstNumber": "27AAACM3456L1Z8", "fssaiLicense": "11524015000444"},
                    "servesVeg": True,
                    "servesNonVeg": True,
                    "features": ["Outdoor Patio", "Valet Parking", "Pet Friendly"],
                },
                images="businesses/chingari.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_9",
                o_uid="owner_9",
                name="Irani Cafe",
                type="CF",
                description="Chai, Bun Maska & All-Day Breakfast",
                tag="Coffee,Fast Food,Bakery",
                lat=18.5463,
                lng=73.9033,
                open_duration={"open": "06:30 AM", "close": "11:00 PM"},
                info={
                    "slug": "irani-cafe",
                    "address": {
                        "area": "Kalyani Nagar",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411006",
                        "full": "Central Avenue, Near Bishop's School, Kalyani Nagar, Pune, Maharashtra 411006",
                    },
                    "contact": {"phone": "+91 9822099001", "email": "hi@iranicafepune.com"},
                    "legal": {"name": "Irani Cafe Pune", "gstNumber": "27AAACI7890N1Z1", "fssaiLicense": "11524015000555"},
                    "servesVeg": True,
                    "servesNonVeg": True,
                    "features": ["Breakfast Favorite", "Pocket Friendly", "Indoor Seating"],
                },
                images="businesses/bombon.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
            Business(
                business_uid="biz_10",
                o_uid="owner_10",
                name="Durvankur Dining Hall",
                type="RS",
                description="Traditional Maharashtrian & Veg Thali",
                tag="North Indian,South Indian",
                lat=18.5074,
                lng=73.8478,
                open_duration={"open": "12:00 PM", "close": "10:30 PM"},
                info={
                    "slug": "durvankur-dining-hall",
                    "address": {
                        "area": "Tilak Road, Sadashiv Peth",
                        "city": "Pune",
                        "state": "Maharashtra",
                        "pincode": "411030",
                        "full": "1166, Tilak Road, Sadashiv Peth, Pune, Maharashtra 411030",
                    },
                    "contact": {"phone": "+91 9822112233", "email": "info@durvankur.com"},
                    "legal": {"name": "Durvankur Dining Hall", "gstNumber": "27AAACD2345P1Z3", "fssaiLicense": "11524015000666"},
                    "servesVeg": True,
                    "servesNonVeg": False,
                    "features": ["Pure Veg", "Unlimited Thali", "Family Seating"],
                },
                images="businesses/ayodhya.webp",
                is_open=True,
                close_reason=None,
                is_active=True,
            ),
        ]
        _add_if_missing(db, Business, "business_uid", businesses)

        # 3. Sample Reviews (average rating & count are computed from this table)
        now = datetime.now(timezone.utc)
        reviews = [
            BusinessReview(review_uid="rev_1", business_uid="biz_1", rating=4.3, review="Great North Indian food!", timestamp=now - timedelta(days=10), u_uid="u_1"),
            BusinessReview(review_uid="rev_2", business_uid="biz_2", rating=4.6, review="Amazing coffee and desserts.", timestamp=now - timedelta(days=9), u_uid="u_2"),
            BusinessReview(review_uid="rev_3", business_uid="biz_3", rating=4.5, review="Best pure veg family place.", timestamp=now - timedelta(days=8), u_uid="u_3"),
            BusinessReview(review_uid="rev_4", business_uid="biz_4", rating=3.8, review="Fresh breads and cakes.", timestamp=now - timedelta(days=7), u_uid="u_4"),
            BusinessReview(review_uid="rev_5", business_uid="biz_1", rating=4.5, review="Butter chicken and ambience are top notch.", timestamp=now - timedelta(days=6), u_uid="u_5"),
            BusinessReview(review_uid="rev_6", business_uid="biz_5", rating=4.7, review="Classic SPDP and Mysore Masala Dosa!", timestamp=now - timedelta(days=5), u_uid="u_6"),
            BusinessReview(review_uid="rev_7", business_uid="biz_5", rating=4.5, review="Always crowded but totally worth the wait.", timestamp=now - timedelta(days=4), u_uid="u_7"),
            BusinessReview(review_uid="rev_8", business_uid="biz_6", rating=4.4, review="Bun maska with Irani chai is unbeatable.", timestamp=now - timedelta(days=4), u_uid="u_8"),
            BusinessReview(review_uid="rev_9", business_uid="biz_7", rating=4.8, review="Best Shrewsbury biscuits in Pune.", timestamp=now - timedelta(days=3), u_uid="u_9"),
            BusinessReview(review_uid="rev_10", business_uid="biz_8", rating=4.6, review="Lovely courtyard seating and Asian starters.", timestamp=now - timedelta(days=2), u_uid="u_10"),
            BusinessReview(review_uid="rev_11", business_uid="biz_9", rating=4.3, review="Quick breakfast stop in Kalyani Nagar.", timestamp=now - timedelta(days=2), u_uid="u_11"),
            BusinessReview(review_uid="rev_12", business_uid="biz_10", rating=4.5, review="Authentic unlimited Maharashtrian thali.", timestamp=now - timedelta(days=1), u_uid="u_12"),
        ]
        _add_if_missing(db, BusinessReview, "review_uid", reviews)

        # 4. Menu Sections & Menu Items
        menu_data = {
            "biz_1": {
                "specials": [
                    ("Butter Chicken", 320, "items/DalMakhani.webp"),
                    ("Paneer Tikka", 280, "items/PaneerBiryani.webp"),
                    ("Chicken Biryani", 340, "items/DalMakhani.webp"),
                    ("Veg Thali", 260, "items/PaneerBiryani.webp"),
                ],
                "sections": [
                    ("Starters", [("Paneer Tikka", 280), ("Veg Spring Roll", 180), ("Chicken Lollipop", 300), ("Crispy Corn", 170)]),
                    ("Main Course", [("Butter Chicken", 320), ("Kadai Paneer", 290), ("Dal Makhani", 240), ("Mix Veg", 220)]),
                    ("Breads", [("Butter Naan", 45), ("Garlic Naan", 60), ("Tandoori Roti", 35), ("Laccha Paratha", 65)]),
                    ("Rice & Biryani", [("Veg Biryani", 250), ("Chicken Biryani", 340), ("Jeera Rice", 160), ("Steam Rice", 120)]),
                    ("Desserts", [("Gulab Jamun", 90), ("Brownie", 140), ("Ice Cream", 120), ("Rasmalai", 110)]),
                ],
            },
            "biz_2": {
                "specials": [
                    ("Cold Coffee", 180, "items/DalMakhani.webp"),
                    ("Red Velvet Cake", 220, "items/PaneerBiryani.webp"),
                    ("Alfredo Pasta", 260, "items/DalMakhani.webp"),
                ],
                "sections": [
                    ("Coffee", [("Espresso", 120), ("Cappuccino", 170), ("Latte", 180), ("Mocha", 200)]),
                    ("Beverages", [("Cold Coffee", 180), ("Oreo Shake", 220), ("Mango Smoothie", 200), ("Virgin Mojito", 170)]),
                    ("Sandwiches", [("Veg Sandwich", 160), ("Grilled Cheese", 180), ("Club Sandwich", 210), ("Paneer Sandwich", 190)]),
                    ("Pizza & Pasta", [("Margherita Pizza", 260), ("Farmhouse Pizza", 320), ("Alfredo Pasta", 260), ("Arrabbiata Pasta", 250)]),
                    ("Desserts", [("Cheesecake", 220), ("Brownie", 160), ("Red Velvet Cake", 220), ("Chocolate Muffin", 140)]),
                ],
            },
            "biz_3": {
                "specials": [
                    ("Special Veg Thali", 280, "items/DalMakhani.webp"),
                    ("Paneer Butter Masala", 300, "items/PaneerBiryani.webp"),
                    ("Masala Dosa", 150, "items/DalMakhani.webp"),
                ],
                "sections": [
                    ("South Indian", [("Masala Dosa", 150), ("Idli Sambar", 100), ("Medu Vada", 120), ("Uttapam", 170)]),
                    ("Punjabi", [("Paneer Butter Masala", 300), ("Shahi Paneer", 310), ("Dal Fry", 220), ("Veg Kolhapuri", 260)]),
                    ("Rice", [("Veg Biryani", 240), ("Jeera Rice", 150), ("Fried Rice", 210), ("Curd Rice", 180)]),
                    ("Breads", [("Butter Naan", 45), ("Chapati", 20), ("Tandoori Roti", 35), ("Kulcha", 60)]),
                    ("Desserts", [("Gulab Jamun", 90), ("Jalebi", 100), ("Rasmalai", 110), ("Fruit Custard", 130)]),
                ],
            },
            "biz_4": {
                "specials": [
                    ("Chocolate Truffle Cake", 650, "items/DalMakhani.webp"),
                    ("Blueberry Cheesecake", 240, "items/PaneerBiryani.webp"),
                    ("Garlic Bread", 140, "items/DalMakhani.webp"),
                ],
                "sections": [
                    ("Cakes", [("Chocolate Cake", 600), ("Black Forest", 580), ("Red Velvet", 650), ("Pineapple Cake", 520)]),
                    ("Pastries", [("Chocolate Pastry", 120), ("Fruit Pastry", 130), ("Red Velvet Pastry", 150), ("Butterscotch Pastry", 140)]),
                    ("Breads", [("Garlic Bread", 140), ("Whole Wheat Bread", 90), ("Baguette", 110), ("Multigrain Bread", 120)]),
                    ("Cookies", [("Choco Chip Cookie", 70), ("Butter Cookie", 60), ("Oat Cookie", 80), ("Almond Cookie", 90)]),
                    ("Coffee", [("Espresso", 120), ("Cappuccino", 170), ("Latte", 180), ("Americano", 160)]),
                ],
            },
            "biz_5": {
                "specials": [
                    ("SPDP", 140, "items/PaneerBiryani.webp"),
                    ("Mysore Masala Dosa", 160, "items/DalMakhani.webp"),
                    ("Filter Coffee", 60, "items/PaneerBiryani.webp"),
                ],
                "sections": [
                    ("Dosas", [("Plain Dosa", 100), ("Masala Dosa", 130), ("Mysore Masala Dosa", 160), ("Cheese Dosa", 170)]),
                    ("Snacks", [("SPDP", 140), ("Sabudana Vada", 90), ("Idli Sambar", 80), ("Medu Vada", 90)]),
                    ("Beverages", [("Filter Coffee", 60), ("Cold Coffee", 120), ("Kokum Sharbat", 70), ("Fresh Lime Soda", 65)]),
                ],
            },
            "biz_6": {
                "specials": [
                    ("Bun Maska", 60, "items/PaneerBiryani.webp"),
                    ("Irani Chai", 40, "items/DalMakhani.webp"),
                    ("Keema Pav", 210, "items/PaneerBiryani.webp"),
                ],
                "sections": [
                    ("Cafe Classics", [("Bun Maska", 60), ("Bun Omelette", 110), ("Cheese Omelette", 120), ("Keema Pav", 210)]),
                    ("Tea & Coffee", [("Irani Chai", 40), ("Black Tea", 30), ("Cold Coffee", 110), ("Hot Chocolate", 130)]),
                ],
            },
            "biz_7": {
                "specials": [
                    ("Shrewsbury Biscuits (500g)", 320, "items/DalMakhani.webp"),
                    ("Mawa Cake", 240, "items/PaneerBiryani.webp"),
                ],
                "sections": [
                    ("Biscuits", [("Shrewsbury Biscuits", 320), ("Wine Biscuits", 220), ("Ginger Biscuits", 180), ("Butter Biscuits", 200)]),
                    ("Cakes & Bread", [("Mawa Cake", 240), ("Plum Cake", 360), ("Brun Pav", 40), ("Milk Bread", 60)]),
                ],
            },
            "biz_8": {
                "specials": [
                    ("Pad Thai Noodles", 380, "items/DalMakhani.webp"),
                    ("Green Thai Curry", 420, "items/PaneerBiryani.webp"),
                ],
                "sections": [
                    ("Starters", [("Crystal Dumplings", 290), ("Satay Chicken", 340), ("Crispy Lotus Stem", 310)]),
                    ("Mains", [("Pad Thai Noodles", 380), ("Green Thai Curry", 420), ("Red Thai Curry", 420), ("Nasi Goreng", 390)]),
                ],
            },
            "biz_9": {
                "specials": [
                    ("Bun Maska & Chai Combo", 95, "items/PaneerBiryani.webp"),
                    ("Egg Kejriwal", 160, "items/DalMakhani.webp"),
                ],
                "sections": [
                    ("All-Day Breakfast", [("Bun Maska", 55), ("Egg Kejriwal", 160), ("Akuri on Toast", 170), ("Masala Omelette", 110)]),
                    ("Beverages", [("Irani Chai", 45), ("Parsi Coffee", 80), ("Thick Cold Coffee", 140)]),
                ],
            },
            "biz_10": {
                "specials": [
                    ("Unlimited Veg Thali", 390, "items/DalMakhani.webp"),
                    ("Aamras Puri", 240, "items/PaneerBiryani.webp"),
                ],
                "sections": [
                    ("Thalis", [("Unlimited Veg Thali", 390), ("Mini Thali", 240), ("Jain Thali", 390)]),
                    ("Sweets", [("Puran Poli", 110), ("Aamras", 160), ("Shrikhand", 130)]),
                ],
            },
        }

        default_section_images = ["items/menuItem.webp", "items/PaneerBiryani.webp"]

        sections_to_add = []
        items_to_add = []

        for biz_uid, data in menu_data.items():
            special_sec_uid = f"{biz_uid}_special"
            sections_to_add.append(
                MenuSection(
                    section_uid=special_sec_uid,
                    business_uid=biz_uid,
                    name="Today's Special",
                    images=[],
                    sequence=0,
                )
            )
            for idx, (name, price, image) in enumerate(data["specials"], start=1):
                items_to_add.append(
                    MenuItem(
                        item_uid=f"{biz_uid}_sp_{idx}",
                        section_uid=special_sec_uid,
                        name=name,
                        description=json.dumps({"price": price, "image": image}),
                        tag=1,
                    )
                )

            for sec_idx, (sec_name, items) in enumerate(data["sections"], start=1):
                sec_uid = f"{biz_uid}_sec_{sec_idx}"
                sections_to_add.append(
                    MenuSection(
                        section_uid=sec_uid,
                        business_uid=biz_uid,
                        name=sec_name,
                        images=default_section_images,
                        sequence=sec_idx,
                    )
                )
                for item_idx, (item_name, price) in enumerate(items, start=1):
                    items_to_add.append(
                        MenuItem(
                            item_uid=f"{sec_uid}_item_{item_idx}",
                            section_uid=sec_uid,
                            name=item_name,
                            description=json.dumps({"price": price}),
                            tag=0,
                        )
                    )

        _add_if_missing(db, MenuSection, "section_uid", sections_to_add)
        _add_if_missing(db, MenuItem, "item_uid", items_to_add)

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
    print("Database seeded successfully.")
