// components/services/service-configure-dialog.tsx - FIXED VERSION
"use client";

import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ISPService } from "@/types/service.types";
import { ServicesAPI } from "@/lib/api/service";
import { toast } from "react-hot-toast";
import { Copy, KeyRound } from "lucide-react";

const defaultServiceTemplates: Record<string, { baseUrl: string; apiVersion: string; config: string }> = {
    TSHUL: {
        baseUrl: "https://kisan-net.tshul.app/api",
        apiVersion: "v1",
        config: JSON.stringify({
            is_pan_necessary: true,
            timeout: 30000,
            retryAttempts: 3,
            demoCredentials: {
                username: "demo@kisan.net.np",
                password: "demo@kisan.net.np@123"
            }
        }, null, 2)
    },
    NEPURIX: {
        baseUrl: "https://your-nepurix-host.example",
        apiVersion: "v1",
        config: JSON.stringify({ isDefault: true, is_pan_necessary: false, timeout: 30000, retryAttempts: 3 }, null, 2)
    },
    RADIUS: {
        baseUrl: "http://10.3.2.6:3005/api",
        apiVersion: "v1",
        config: JSON.stringify({
            timeout: 10000,
            secret: "Kisan@radius",
            defaultCredentials: {
                username: "radius",
                password: "Kisan@radius"
            }
        }, null, 2)
    },
    YEASTAR: {
        baseUrl: "http://10.3.2.50",
        apiVersion: "v2.0.0",
        config: JSON.stringify({
            tcp_port: 8333,
            api_port: 80,
            version: "2.0.0",
            defaultCredentials: {
                pbx_ip: "10.3.2.50",
                username: "kisan",
                password: "Kisan@123"
            }
        }, null, 2)
    },
    ASTERISK: {
        baseUrl: "http://10.3.2.51",
        apiVersion: "v1",
        config: JSON.stringify({
            ami_port: 5038,
            ari_port: 8088,
            ari_app_name: "kisan",
            defaultCredentials: {
                ami_host: "10.3.2.51",
                ami_port: "5038",
                ami_username: "kisan_ami",
                ami_password: "AmiPassword@123",
                ari_host: "10.3.2.51",
                ari_port: "8088",
                ari_username: "kisan_ari",
                ari_password: "AriPassword@123",
                ari_app_name: "kisan"
            }
        }, null, 2)
    },
    NETTV: {
        baseUrl: "https://resources.geniustv.dev.geniussystems.com.np",
        apiVersion: "v1",
        config: JSON.stringify({
            timeout: 60000,
            retry: 3,
            defaultCredentials: {
                api_key: "5c232ef1fdf138",
                api_secret: "72b7b119b2b98983e1ad33a385b08df489",
                app_key: "",
                app_secret: "",
                reseller_id: "",
                reseller_username: ""
            }
        }, null, 2)
    },
    MIKROTIK: {
        baseUrl: "http://10.1.5.2",
        apiVersion: "v1",
        config: JSON.stringify({
            port: 8728,
            use_ssl: false,
            timeout: 5000,
            defaultCredentials: {
                username: "bipin",
                password: "bipin"
            }
        }, null, 2)
    },
    ESEWA: {
        baseUrl: "https://rc-epay.esewa.com.np",
        apiVersion: "v1",
        config: JSON.stringify({
            integrationMode: "TOKEN_BASED",
            environment: "uat",
            tokenEnabled: true,
            epayEnabled: true,
            productCode: "EPAYTEST",
            epaySecretKey: "8gBm/:&EnhH.1/q",
            timeout: 30000
        }, null, 2)
    },
    KHALTI: {
        baseUrl: "https://khalti.com/api/v2",
        apiVersion: "v2",
        config: JSON.stringify({
            environment: "test",
            timeout: 30000
        }, null, 2)
    },
    GENIEACS: {
        baseUrl: "http://10.3.2.6:7557",
        apiVersion: "v1",
        config: JSON.stringify({
            timeout: 10000,
            defaultCredentials: {
                username: "admin",
                password: "password",
                base_url: "http://10.3.2.6:7557"
            }
        }, null, 2)
    },
    AAKASHSMS: {
        baseUrl: "https://sms.aakashsms.com",
        apiVersion: "v4",
        config: JSON.stringify({
            timeout: 30000,
            defaultCredentials: {
                auth_token: "",
                sender_id: ""
            }
        }, null, 2)
    },
    SPARROWSMS: {
        baseUrl: "https://api.sparrowsms.com/v2",
        apiVersion: "v2",
        config: JSON.stringify({
            timeout: 30000,
            defaultCredentials: {
                auth_token: "",
                sender_id: ""
            }
        }, null, 2)
    },
    NEPALPAY_QR: {
        baseUrl: "",
        apiVersion: "v1",
        config: JSON.stringify({
            timeout: 15000,
            defaultCredentials: {
                merchant_id: "",
                merchant_name: "",
                merchant_category_code: "4814",
                merchant_country: "NP",
                merchant_city: "Kathmandu",
                merchant_postal_code: "44600",
                merchant_language: "en",
                terminal_id: "TERM01",
                acquirer_id: "",
                user_id: "",
                username: "",
                password: "",
                private_key_pem: "",
                pfx_base64: "",
                pfx_password: "",
                api_key: "",
                callback_username: "",
                callback_password: "",
                callback_secret_key: "",
                generate_qr_path: "/qr/generateQR/gateway",
                status_check_path: ""
            }
        }, null, 2)
    }
};

interface ServiceConfigureDialogProps {
    service: ISPService;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export function ServiceConfigureDialog({
    service,
    open,
    onOpenChange,
    onSuccess,
}: ServiceConfigureDialogProps) {
    const [loading, setLoading] = useState(false);
    
    // Determine the template config based on the service code if service has no baseUrl (catalog view)
    const template = defaultServiceTemplates[service.service.code];
    
    const [formData, setFormData] = useState({
        baseUrl: service.baseUrl || template?.baseUrl || "",
        apiVersion: service.apiVersion || template?.apiVersion || "v1",
        isActive: service.isActive,
        config: service.config 
            ? (typeof service.config === 'string' ? service.config : JSON.stringify(service.config, null, 2))
            : (template?.config || "{}"),
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);

            let config;
            try {
                config = JSON.parse(formData.config);
            } catch {
                throw new Error("Invalid JSON configuration");
            }

            const response = await ServicesAPI.configureService({
                serviceCode: service.service.code,
                baseUrl: formData.baseUrl || undefined,
                apiVersion: formData.apiVersion,
                config,
                isActive: formData.isActive,
            });

            if (response.success) {
                toast.success(response.message || "Service configuration updated successfully");
                onSuccess();
                onOpenChange(false);
            } else {
                toast.error((response as any).error || "Failed to update service configuration");
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update service configuration");
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field: string, value: any) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const accountingService = ["TSHUL", "NEPURIX"].includes(service.service.code);
    const isNepalPayQr = service.service.code === "NEPALPAY_QR";
    const callbackCreds = (() => {
        try {
            const parsed = JSON.parse(formData.config || "{}");
            const creds = parsed.defaultCredentials || parsed.credentials || parsed;
            return {
                username: creds.callback_username || "",
                password: creds.callback_password || "",
                secretKey: creds.callback_secret_key || creds.api_key || "",
            };
        } catch {
            return { username: "", password: "", secretKey: "" };
        }
    })();

    const generateNepalPayCallbackCredentials = () => {
        try {
            const parsed = JSON.parse(formData.config || "{}");
            const target = parsed.defaultCredentials || parsed.credentials || parsed;
            const bytes = (len: number) => {
                const arr = new Uint8Array(len);
                window.crypto.getRandomValues(arr);
                return arr;
            };
            const toHex = (arr: Uint8Array) => Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
            const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#%";
            const passArr = bytes(20);
            const generatedPassword = Array.from(passArr, (b) => chars[b % chars.length]).join("");
            const generatedUsername = `nchl_cb_${toHex(bytes(4))}`;
            const generatedSecret = toHex(bytes(32));

            target.callback_username = generatedUsername;
            target.callback_password = generatedPassword;
            target.callback_secret_key = generatedSecret;
            if (!parsed.defaultCredentials && !parsed.credentials) {
                parsed.defaultCredentials = target;
            }
            handleInputChange("config", JSON.stringify(parsed, null, 2));
            toast.success("Generated callback credentials. Click Save Changes to persist.");
        } catch {
            toast.error("Fix the configuration JSON before generating callback credentials");
        }
    };

    const callbackUrl = typeof window !== "undefined"
        ? `${window.location.origin}/api/nchl/payment/callback`
        : "https://cms.arrownet.com.np/api/nchl/payment/callback";

    const copyNepalPayCallbackDetails = () => {
        const text = [
            `Payment Posting Callback URL: ${callbackUrl}`,
            `Method: POST`,
            `Auth Type: Basic Auth`,
            `Username: ${callbackCreds.username || "(not generated yet)"}`,
            `Password: ${callbackCreds.password || "(not generated yet)"}`,
            `Secret Key (HMAC-SHA256): ${callbackCreds.secretKey || "(not generated yet)"}`,
        ].join("\n");
        navigator.clipboard.writeText(text);
        toast.success("Callback details copied for NCHL");
    };
    const panNecessary = (() => {
        try {
            const config = JSON.parse(formData.config || "{}");
            return config.is_pan_necessary ?? config.requiresPan ?? service.service.code === "TSHUL";
        } catch { return service.service.code === "TSHUL"; }
    })();
    const setPanNecessary = (checked: boolean) => {
        try {
            const config = JSON.parse(formData.config || "{}");
            config.is_pan_necessary = checked;
            handleInputChange("config", JSON.stringify(config, null, 2));
        } catch { toast.error("Fix the configuration JSON before changing PAN validation"); }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[540px] max-h-[88vh] overflow-y-auto">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Configure {service.service.name}</DialogTitle>
                        <DialogDescription>
                            Update the service configuration and connection settings.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="baseUrl">Base URL *</Label>
                            <Input
                                id="baseUrl"
                                placeholder="https://api.example.com"
                                value={formData.baseUrl}
                                onChange={(e) => handleInputChange("baseUrl", e.target.value)}
                                required
                            />
                            <p className="text-xs text-gray-500">
                                The base URL for the service API (e.g., https://api.example.com)
                            </p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="apiVersion">API Version</Label>
                            <Input
                                id="apiVersion"
                                placeholder="v1"
                                value={formData.apiVersion}
                                onChange={(e) => handleInputChange("apiVersion", e.target.value)}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="config">Configuration (JSON)</Label>
                            <Textarea
                                id="config"
                                placeholder="{}"
                                value={formData.config}
                                onChange={(e) => handleInputChange("config", e.target.value)}
                                rows={6}
                                className="font-mono text-sm"
                            />
                            <p className="text-xs text-gray-500">
                                Service-specific configuration in JSON format
                            </p>
                        </div>

                        {isNepalPayQr && (
                            <div className="rounded-lg border border-red-200/80 bg-red-50/40 dark:border-red-900/40 dark:bg-red-950/20 p-3 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <p className="text-xs font-semibold text-foreground">Payment Posting Callback Credentials (Send to NCHL)</p>
                                        <p className="text-[11px] text-muted-foreground">
                                            Generate your own Basic Auth username, password, and HMAC secret key for NCHL to call your callback URL.
                                        </p>
                                    </div>
                                </div>
                                <div className="text-[11px] font-mono space-y-1 rounded bg-background/80 p-2 border">
                                    <div className="truncate"><span className="text-muted-foreground">URL:</span> {callbackUrl}</div>
                                    <div className="truncate"><span className="text-muted-foreground">Username:</span> {callbackCreds.username || "—"}</div>
                                    <div className="truncate"><span className="text-muted-foreground">Password:</span> {callbackCreds.password || "—"}</div>
                                    <div className="truncate"><span className="text-muted-foreground">Secret Key:</span> {callbackCreds.secretKey || "—"}</div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Button type="button" size="sm" variant="outline" onClick={generateNepalPayCallbackCredentials} className="gap-1.5">
                                        <KeyRound className="h-3.5 w-3.5" />
                                        Generate Callback Credentials
                                    </Button>
                                    <Button type="button" size="sm" variant="secondary" onClick={copyNepalPayCallbackDetails} className="gap-1.5">
                                        <Copy className="h-3.5 w-3.5" />
                                        Copy All for NCHL
                                    </Button>
                                </div>
                            </div>
                        )}

                        <div className="flex items-center justify-between">
                            {accountingService && <div className="flex w-full items-center justify-between rounded-lg border p-3">
                                <div className="space-y-0.5"><Label htmlFor="panNecessary">PAN number required</Label><p className="text-xs text-gray-500">Require a valid PAN when provisioning customers to {service.service.name}.</p></div>
                                <Switch id="panNecessary" checked={Boolean(panNecessary)} onCheckedChange={setPanNecessary} />
                            </div>}
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="isActive">Service Status</Label>
                                <p className="text-xs text-gray-500">
                                    Enable or disable this service
                                </p>
                            </div>
                            <Switch
                                id="isActive"
                                checked={formData.isActive}
                                onCheckedChange={(checked) => handleInputChange("isActive", checked)}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
