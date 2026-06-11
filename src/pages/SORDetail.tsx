import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getSorById } from '@/services/sor';

interface SOR {
    id: string;
    sor_code: string;
    short_description: string;
    description: string;
    category: string;
    unit: string;
    price: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export default function SORDetail() {
    const { id } = useParams<{ id: string }>();
    const [sor, setSor] = useState<SOR | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchSORDetail = async () => {
            try {
                const response = await getSorById(id);
                setSor(response);
                setLoading(false);
            } catch (err) {
                setError('Failed to load SOR details');
                setLoading(false);
            }
        };

        fetchSORDetail();
    }, [id]);

    if (loading) return <div className="p-8">Loading...</div>;
    if (error) return <div className="p-8 text-red-600">{error}</div>;

    return (
        <AppLayout>
            <div className="space-y-6 pb-20">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate(-1)}
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold">SOR Details</h1>
                            <p className="text-muted-foreground">
                                View complete SOR information
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/sor/${id}/edit`)}
                    >
                        <Edit className="mr-2 h-4 w-4" /> Edit
                    </Button>
                </div>

                <Card className="overflow-hidden border-0 shadow-lg">
                    <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 text-white p-8">
                        <div className="flex justify-between items-start">
                            <div>
                                <h2 className="text-4xl font-bold py-4">{sor?.sor_code}</h2>
                            </div>
                            <Badge
                                className={
                                    sor?.is_active
                                        ? "bg-green-500 hover:bg-green-500"
                                        : "bg-red-500 hover:bg-red-500"
                                }
                            >
                                {sor?.is_active ? "Active" : "Inactive"}
                            </Badge>
                        </div>
                    </div>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <h3 className="text-lg font-semibold mb-4">
                            Name
                        </h3>

                        <div className="prose max-w-none text-muted-foreground">
                            {sor?.short_description || "-"}
                        </div>
                    </CardContent>
                </Card>
                {/* Stats */}
                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardContent className="p-6">
                            <p className="text-sm text-muted-foreground">
                                Category
                            </p>
                            <p className="mt-2 text-xl font-semibold capitalize">
                                {sor?.category?.replace(/_/g, ' ') || "-"}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-6">
                            <p className="text-sm text-muted-foreground">
                                Unit
                            </p>
                            <p className="mt-2 text-xl font-semibold capitalize">
                                {sor?.unit || "-"}
                            </p>
                        </CardContent>
                    </Card>
                </div>
                {/* Description */}
                <Card>
                    <CardContent className="p-6">
                        <h3 className="text-lg font-semibold mb-4">
                            Description
                        </h3>
                        <div className="prose max-w-none text-muted-foreground">
                            {sor?.description || "-"}
                        </div>
                    </CardContent>
                </Card>
                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardContent className="p-6">
                            <p className="text-sm text-muted-foreground">
                                SOR Price
                            </p>
                            <p className="mt-2 text-3xl font-bold">
                                £{sor?.price || "-"}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-6">
                            <p className="text-sm text-muted-foreground">
                                Created At
                            </p>
                            <p className="mt-2 text-xl font-semibold capitalize">
                                {new Date(sor?.created_at).toLocaleString() || "-"}
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}