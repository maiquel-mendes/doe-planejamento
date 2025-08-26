import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type { PlanningFormData } from '@/hooks/use-operational-planning-form';
import type { Location, Vehicle, OperationalFunction } from '@/types/operational-planning';
import type { User } from '@/types/auth';
import { useId } from 'react';
import { GoogleMapsLink } from "@/components/ui/google-maps-link";

interface DetailsFormSectionProps {
  locations: Location[];
  vehicles: Vehicle[];
  users: User[];
  functions: OperationalFunction[];
}

export function DetailsFormSection({ locations, vehicles, users, functions }: DetailsFormSectionProps) {
  const { register, setValue, getValues, watch, formState } = useFormContext<PlanningFormData>();
  const id = useId();

  const assignments = watch('assignments');

  const hospitalLat = watch('medicalPlan.hospitalLocation.latitude');
  const hospitalLon = watch('medicalPlan.hospitalLocation.longitude');

  const aphMedics = useMemo(() => {
    const aphFunctionCategory = 'APH';
    return assignments
      ?.map(assignment => {
        // Find if any of the assigned functions for this assignment are APH category
        const hasAphFunction = assignment.functionIds?.some(funcId => {
          const func = functions.find(f => f.id === funcId);
          console.log('hasAphFunction', func?.name);
          return func?.name === aphFunctionCategory;
        });

        if (hasAphFunction) {
          return users.find(u => u.id === assignment.userId);
        }
        return null;
      })
      .filter((user): user is User => user !== null) || [];
  }, [assignments, users, functions]);


  const handleHospitalSelect = (locationId: string) => {
    const selectedLocation = locations.find(loc => loc.id === locationId);
    if (selectedLocation) {
      setValue('medicalPlan.hospitalLocation', {
        ...selectedLocation,
        latitude: selectedLocation.latitude !== null && selectedLocation.latitude !== undefined ? (selectedLocation.latitude) : null,
        longitude: selectedLocation.longitude !== null && selectedLocation.longitude !== undefined ? (selectedLocation.longitude) : null,
      }, { shouldValidate: true, shouldDirty: true });
    }
  };

  const handlePasteCoordinates = (event: React.ClipboardEvent<HTMLInputElement>, latFieldName: string, lonFieldName: string) => {
    const pastedText = event.clipboardData.getData('text');
    const parts = pastedText.split(',').map(p => p.trim());

    if (parts.length === 2) {
      const parsedLat = parseFloat(parts[0]);
      const parsedLon = parseFloat(parts[1]);

      if (!isNaN(parsedLat) && !isNaN(parsedLon)) {
        setValue(latFieldName as any, String(parsedLat), { shouldValidate: true, shouldDirty: true });
        setValue(lonFieldName as any, String(parsedLon), { shouldValidate: true, shouldDirty: true });
        event.preventDefault(); // Prevent default paste behavior
      }
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Peculiaridades</CardTitle>
          <CardDescription>Informações específicas da operação</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2">
            <Label htmlFor={`${id}-peculiarities`}>Peculiaridades da Operação</Label>
            <Textarea
              id={`${id}-peculiarities`}
              placeholder="Descreva quaisquer peculiaridades, como objetos de busca, observações gerais ou riscos identificados."
              rows={5}
              {...register('peculiarities')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>APH – Médico</CardTitle>
          <CardDescription>Atendimento pré-hospitalar e suporte médico</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Socorristas (Definidos no Quadro de Funções)</Label>
            <div className="p-3 bg-muted/50 rounded-md min-h-[40px] flex flex-wrap gap-2 items-center">
              {aphMedics.length > 0 ? (
                aphMedics.map(medic => (
                  <Badge key={medic.id} variant="secondary">{medic.name}</Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum operador com função APH atribuída.</p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${id}-medical-procedures`}>Procedimentos</Label>
            <Textarea
              id={`${id}-medical-procedures`}
              placeholder="Descreva os procedimentos de atendimento médico."
              rows={3}
              {...register('medicalPlan.procedures')}
            />
          </div>

          <div className="p-3 bg-muted/50 rounded-md space-y-3">
            <h4 className="text-sm font-medium">Hospital de Referência</h4>
            <div className="grid gap-2">
              <Label>Carregar Localização Existente (Opcional)</Label>
              <Select onValueChange={(value) => handleHospitalSelect(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione para carregar dados..." />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name} ({loc.address})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor={`${id}-hospital-location-name`}>Nome do Local</Label>
                <Input id={`${id}-hospital-location-name`} {...register('medicalPlan.hospitalLocation.name')} placeholder="Ex: Hospital Municipal" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-hospital-location-address`}>Endereço</Label>
                <Input id={`${id}-hospital-location-address`} {...register('medicalPlan.hospitalLocation.address')} placeholder="Rua, Número, Bairro..." />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-hospital-location-lat`}>Latitude</Label>
                <Input
                  id={`${id}-hospital-location-lat`}
                  type="text"
                  {...register('medicalPlan.hospitalLocation.latitude')}
                  placeholder="-23.550520"
                  onPaste={(e) => handlePasteCoordinates(e, 'medicalPlan.hospitalLocation.latitude', 'medicalPlan.hospitalLocation.longitude')}
                />
                {formState.errors.medicalPlan?.hospitalLocation?.latitude && (
                  <span className="text-red-500 text-xs mt-1">{formState.errors.medicalPlan.hospitalLocation.latitude.message}</span>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-hospital-location-lon`}>Longitude</Label>
                <Input id={`${id}-hospital-location-lon`} type="text" {...register('medicalPlan.hospitalLocation.longitude')} placeholder="-46.633308" onPaste={(e) => handlePasteCoordinates(e, 'medicalPlan.hospitalLocation.latitude', 'medicalPlan.hospitalLocation.longitude')} />
                {formState.errors.medicalPlan?.hospitalLocation?.longitude && (
                  <span className="text-red-500 text-xs mt-1">{formState.errors.medicalPlan.hospitalLocation.longitude.message}</span>
                )}
              </div>
              <div className="grid gap-2 col-span-full">
                <GoogleMapsLink latitude={hospitalLat} longitude={hospitalLon} />
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${id}-ambulance-vehicle`}>Viatura Ambulância</Label>
            <Select
              onValueChange={(value) => setValue('medicalPlan.ambulanceVehicleId', value, { shouldDirty: true })}
              value={watch('medicalPlan.ambulanceVehicleId') || undefined}
            >
              <SelectTrigger id={`${id}-ambulance-vehicle`}>
                <SelectValue placeholder="Selecione a viatura" />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>
                    {vehicle.prefix} - {vehicle.model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}