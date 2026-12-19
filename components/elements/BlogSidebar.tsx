"use client";
import Link from "next/link";

// Reusable SVG Components (assumed to be imported or defined elsewhere)
const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.031 16.6168L22.3137 20.8995L20.8995 22.3137L16.6168 18.031C15.0769 19.263 13.124 20 11 20C6.032 20 2 15.968 2 11C2 6.032 6.032 2 11 2C15.968 2 20 6.032 20 11C20 13.124 19.263 15.0769 18.031 16.6168ZM16.0247 15.8748C17.2475 14.6146 18 12.8956 18 11C18 7.1325 14.8675 4 11 4C7.1325 4 4 7.1325 4 11C4 14.8675 7.1325 18 11 18C12.8956 18 14.6146 17.2475 15.8748 16.0247L16.0247 15.8748Z" />
    </svg>
);

const BreadcrumbArrow = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
    </svg>
);

// Data for blog categories
const blogCategories = [
    { name: "Construction Materials (AAC Blocks)", href: "/properties?category=construction-materials" },
    { name: "Real Estate & Housing", href: "/properties?category=real-estate-housing" },
    { name: "Hotel & Restaurant", href: "/properties?category=hotel-restaurant" },
    { name: "Student Hostel", href: "/properties?category=student-hostel" },
    { name: "Healthcare & Medical Services", href: "/properties?category=healthcare-medical-services" },
];

// Featured links when no dynamic blog posts are injected
const featuredPosts: Array<{ image: string; date: string; title: string; link: string }> = [
    {
        image: "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2",
        date: "Shopno Green City Ltd.",
        title: "Browse All Products & Services",
        link: "/properties",
    },
    {
        image: "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2",
        date: "Construction Materials",
        title: "AAC Blocks (100 / 110 / 120 mm)",
        link: "/properties?category=construction-materials",
    },
    {
        image: "/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2",
        date: "Tangail Office",
        title: "Contact Shopno Green City Ltd.",
        link: "/contact",
    },
];

const FeaturedPost = ({ image, date, title, link }: (typeof featuredPosts)[0]) => (
    <div className="post-auhtor-area">
        <div className="img1">
            <img src={image} alt={title} />
        </div>
        <div className="content">
            <Link href="#" className="date">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2 11H22V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V11ZM17 3H21C21.5523 3 22 3.44772 22 4V9H2V4C2 3.44772 2.44772 3 3 3H7V1H9V3H15V1H17V3Z" />
                </svg>{" "}
                {date}
            </Link>
            <Link href={link} className="head">
                {title}
            </Link>
        </div>
    </div>
);

// BlogSidebar Component
export default function BlogSidebar() {
    return (
        <div className="blog-siderbar">
            <div className="all-category">
                {/* Search Area */}
                <div className="search-area">
                    <h3>Search Blog</h3>
                    <div className="space24" />
                    <form>
                        <input type="text" placeholder="Search..." />
                        <button>
                            <SearchIcon />
                        </button>
                    </form>
                </div>
                <div className="space30" />

                {/* Blog Categories */}
                <div className="categories-area">
                    <h3>Our Divisions</h3>
                    <ul className="ps-0">
                        {blogCategories.map((category, index) => (
                            <li key={index}>
                                <Link href={category.href}>
                                    {category.name} <BreadcrumbArrow />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="space30" />

                {/* Featured Posts */}
                <div className="posts-area">
                    <h3>Quick Highlights</h3>
                    {featuredPosts.map((post, index) => (
                        <FeaturedPost key={index} {...post} />
                    ))}
                </div>
                <div className="space30" />

                {/* Popular Tags */}
                <div className="tags-area">
                    <h3>Divisions</h3>
                    <div className="space12" />
                    <div className="d-flex gap-1 flex-wrap">
                        <Link href="/properties?category=construction-materials">#AACBlocks</Link>
                        <Link href="/properties?category=real-estate-housing">#HousingTangail</Link>
                        <Link href="/properties?category=hotel-restaurant">#HotelAndRestaurant</Link>
                        <Link href="/properties?category=student-hostel">#StudentHostel</Link>
                        <Link href="/properties?category=healthcare-medical-services">#Healthcare</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
