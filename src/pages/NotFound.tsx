import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';

const NotFound = () => {
  const location = useLocation();
  useEffect(() => {
    console.error("404:", location.pathname);
  }, [location.pathname]);

  return (
    <>
      <Helmet><title>পৃষ্ঠা পাওয়া যায়নি | I Mega Mart</title></Helmet>
      <main className="container py-20 text-center">
        <p className="text-6xl font-heading font-extrabold text-primary/20 mb-4">404</p>
        <h1 className="text-xl font-heading font-bold mb-2">পৃষ্ঠাটি খুঁজে পাওয়া যায়নি</h1>
        <p className="text-sm text-muted-foreground mb-6">আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি বিদ্যমান নেই।</p>
        <Link to="/"><Button><Home className="w-4 h-4 mr-2" /> হোমপেজে যান</Button></Link>
      </main>
    </>
  );
};

export default NotFound;
