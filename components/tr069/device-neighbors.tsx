"use client";

import { useEffect, useState } from "react";
import { CardContainer } from "@/components/ui/card-container";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Laptop, Smartphone, Tv, Router, Gamepad, Monitor } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { safeGenieStr } from "@/lib/genieacs";
import { toast } from "react-hot-toast";

interface ConnectedDevice {
  macAddress: string;
  ipAddress: string;
  hostName?: string;
  active?: boolean | string;
  leaseTimeRemaining?: number;
  interfaceType?: string;
}

interface TR069DeviceNeighborsProps {
  deviceId: string;
}

export function TR069DeviceNeighbors({ deviceId }: TR069DeviceNeighborsProps) {
  const [connectedDevices, setConnectedDevices] = useState<ConnectedDevice[] | string>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [acsStatusMessage, setAcsStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const safeId = String(deviceId ?? "").trim();
    if (!safeId || ["null", "undefined", "n/a"].includes(safeId.toLowerCase())) {
      setAcsStatusMessage("Device not connected to ACS");
      setIsLoading(false);
      return;
    }
    const fetchConnectedDevices = async () => {
      try {
        setIsLoading(true);
        setAcsStatusMessage(null);
        const data = await apiRequest<{ success: boolean; data: any; message?: string; error?: string }>(
          `/services/genieacs/devices/${encodeURIComponent(safeId)}/connected-devices-info`,
          { suppressToast: true }
        );
        if (data.success) {
          const devices = Array.isArray(data.data) ? data.data : (data.data?.connectedDevices || []);
          setConnectedDevices(devices);
        } else {
          setConnectedDevices([]);
          setAcsStatusMessage(data.message || data.error || "Device not found in ACS");
        }
      } catch (error: any) {
        const msg = String(error?.message || "");
        setConnectedDevices([]);
        setAcsStatusMessage(/not found/i.test(msg) ? "Device not found in ACS" : "Device not connected to ACS");
      } finally {
        setIsLoading(false);
      }
    };
    fetchConnectedDevices();
  }, [deviceId]);

  const getDeviceIcon = (hostName: string = "") => {
    const name = hostName.toLowerCase();
    if (name.includes("tv") || name.includes("samsung") || name.includes("lg")) return <Tv className="h-4 w-4" />;
    if (name.includes("phone") || name.includes("iphone") || name.includes("android") || name.includes("oneplus") || name.includes("redmi") || name.includes("galaxy")) return <Smartphone className="h-4 w-4" />;
    if (name.includes("router") || name.includes("ap") || name.includes("extender")) return <Router className="h-4 w-4" />;
    if (name.includes("xbox") || name.includes("playstation") || name.includes("ps4") || name.includes("ps5") || name.includes("game")) return <Gamepad className="h-4 w-4" />;
    if (name.includes("printer") || name.includes("prn")) return <Monitor className="h-4 w-4" />;
    return <Laptop className="h-4 w-4" />;
  };

  const formatLastSeen = (active: boolean | any, leaseTimeRemaining: number | any): string => {
    if (typeof active === "boolean" && active) return "Active now";
    if (typeof leaseTimeRemaining === "number") {
      const mins = Math.floor(leaseTimeRemaining / 60);
      return `${mins} min${mins !== 1 ? "s" : ""}`;
    }
    return "N/A";
  };

  const getActiveStatus = (active: boolean | any): "online" | "offline" => {
    if (typeof active === "boolean") return active ? "online" : "offline";
    return "offline";
  };

  const getInterfaceType = (iface: string | any): string => {
    if (typeof iface === "string") return iface;
    return "WiFi";
  };

  if (isLoading) {
    return (
      <CardContainer title="Connected Devices" gradientColor="#6366f1">
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="ml-2 text-muted-foreground">Loading connected devices...</p>
        </div>
      </CardContainer>
    );
  }

  if (acsStatusMessage) {
    return (
      <CardContainer title="Connected Devices" description="Devices currently connected to this router" gradientColor="#6366f1">
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 px-3 py-1 text-xs">
            {acsStatusMessage}
          </Badge>
          <p className="text-xs text-muted-foreground">
            This device is currently offline or not registered in ACS.
          </p>
        </div>
      </CardContainer>
    );
  }

  if (typeof connectedDevices === "string" || !Array.isArray(connectedDevices)) {
    return (
      <CardContainer title="Connected Devices" description="Devices currently connected to this router" gradientColor="#6366f1">
        <div className="text-center py-12 text-muted-foreground">
          {typeof connectedDevices === "string" ? connectedDevices : "No connected devices found."}
        </div>
      </CardContainer>
    );
  }

  const validDevices = connectedDevices.filter(
    (d) => d.macAddress && d.macAddress !== "N/A" && d.ipAddress && d.ipAddress !== "N/A"
  );

  return (
    <CardContainer
      title="Connected Devices"
      description="Devices currently connected to this router"
      gradientColor="#6366f1"
    >
      <div className="rounded-md border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>MAC Address</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Interface</TableHead>
                <TableHead>Last Seen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {validDevices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                    No connected devices found.
                  </TableCell>
                </TableRow>
              ) : (
                validDevices.map((device, index) => {
                  const hostName = safeGenieStr(device.hostName) || "Unknown Device";
                  const macAddress = safeGenieStr(device.macAddress) || "N/A";
                  const ipAddress = safeGenieStr(device.ipAddress) || "N/A";
                  const status = getActiveStatus(device.active);
                  const lastSeen = formatLastSeen(device.active, device.leaseTimeRemaining);
                  const interfaceType = getInterfaceType(safeGenieStr(device.interfaceType));

                  return (
                    <TableRow key={`${macAddress}-${index}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="rounded-md bg-slate-100 dark:bg-slate-800 p-1.5">
                            {getDeviceIcon(hostName)}
                          </div>
                          <div>
                            <div className="font-medium">
                              {hostName}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{macAddress}</TableCell>
                      <TableCell>{ipAddress}</TableCell>
                      <TableCell>
                        <Badge variant={status === "online" ? "success" : "destructive"} className="capitalize">
                          {status}
                        </Badge>
                      </TableCell>
                      <TableCell>{interfaceType}</TableCell>
                      <TableCell>{lastSeen}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </CardContainer>
  );
}