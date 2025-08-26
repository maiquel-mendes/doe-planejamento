import { FormProvider } from 'react-hook-form';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OperationalPlanning } from "@/types/operational-planning";
import { useOperationalPlanningForm, PlanningFormData } from "@/hooks/use-operational-planning-form";
import { usePlanningSelectData } from "@/hooks/use-planning-select-data";

// Import all refactored form sections
import { IntroductionFormSection } from "./form-sections/introduction-form-section";
import { TargetsFormSection } from "./form-sections/targets-form-section";
import { FunctionsFormSection } from "./form-sections/functions-form-section";
import { ScheduleFormSection } from "./form-sections/schedule-form-section";
import { DetailsFormSection } from "./form-sections/details-form-section";
import { CommunicationsFormSection } from './form-sections/communications-form-section';

interface OperationalPlanningFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PlanningFormData) => void;
  planning?: OperationalPlanning | null;
  isLoading?: boolean;
}

export function OperationalPlanningFormModal({
  isOpen,
  onClose,
  onSubmit,
  planning,
  isLoading,
}: OperationalPlanningFormModalProps) {
  const { form } = useOperationalPlanningForm({ planning });
  const { users, functions, vehicles, locations, isLoading: isSelectDataLoading } = usePlanningSelectData();

  const handleFormSubmit = (data: PlanningFormData) => {
    const submitData = { ...data };

    // Convert hospital location lat/lon to numbers
    // if (submitData.medicalPlan?.hospitalLocation) {
    //   if (typeof submitData.medicalPlan.hospitalLocation.latitude === 'string') {
    //     submitData.medicalPlan.hospitalLocation.latitude = submitData.medicalPlan.hospitalLocation.latitude === '' ? null : parseFloat(submitData.medicalPlan.hospitalLocation.latitude.replace(',', '.'));
    //   }
    //   if (typeof submitData.medicalPlan.hospitalLocation.longitude === 'string') {
    //     submitData.medicalPlan.hospitalLocation.longitude = submitData.medicalPlan.hospitalLocation.longitude === '' ? null : parseFloat(submitData.medicalPlan.hospitalLocation.longitude.replace(',', '.'));
    //   }
    // }

    // Convert targets lat/lon to numbers
    // submitData.targets = submitData.targets?.map(target => {
    //   if (target.location) {
    //     if (typeof target.location.latitude === 'string') {
    //       target.location.latitude = target.location.latitude === '' ? null : parseFloat(target.location.latitude.replace(',', '.'));
    //     }
    //     if (typeof target.location.longitude === 'string') {
    //       target.location.longitude = target.location.longitude === '' ? null : parseFloat(target.location.longitude.replace(',', '.'));
    //     }
    //   }
    //   return target;
    // });

    // Handle communicationsPlan for nested writes
    let communicationsPlanPayload: any = undefined; // Use any for now, will refine type later

    if (submitData.communicationsPlan && submitData.communicationsPlan.operatorChannel) {
      const { id, ...rest } = submitData.communicationsPlan;
      if (id) {
        // Existing communications plan, update it
        communicationsPlanPayload = {
          update: rest, // Pass the data to update
        };
      } else {
        // New communications plan, create it
        communicationsPlanPayload = {
          create: rest, // Pass the data to create
        };
      }
    } else if (planning?.communicationsPlan?.id) {
      // Communications plan existed but is now empty, disconnect/delete it
      // For a one-to-one relation, 'delete' is often used to remove the related record
      communicationsPlanPayload = {
        delete: true, // Delete the related record
      };
    }

    // Assign the structured payload back to submitData
    submitData.communicationsPlan = communicationsPlanPayload;

    onSubmit(submitData);
  };

  const handleCancel = () => {
    form.reset();
    onClose();
  };

  const isEditing = !!planning;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? "Editar Planejamento Operacional"
              : "Novo Planejamento Operacional"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Edite as informações do planejamento operacional."
              : "Preencha as informações para criar um novo planejamento operacional."}
          </DialogDescription>
        </DialogHeader>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)}>
            <Tabs defaultValue="introducao" className="w-full">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="introducao">Introdução</TabsTrigger>
                <TabsTrigger value="alvos">Alvos</TabsTrigger>
                <TabsTrigger value="funcoes">Funções</TabsTrigger>
                <TabsTrigger value="comunicacoes">Comunicações</TabsTrigger>
                <TabsTrigger value="horarios">Horários</TabsTrigger>
                <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
              </TabsList>

              <div className="mt-4">
                <TabsContent value="introducao">
                  <IntroductionFormSection />
                </TabsContent>
                <TabsContent value="alvos">
                  <TargetsFormSection locations={locations} />
                </TabsContent>
                <TabsContent value="funcoes">
                  <FunctionsFormSection users={users} functions={functions} vehicles={vehicles} />
                </TabsContent>
                <TabsContent value="comunicacoes">
                  <CommunicationsFormSection />
                </TabsContent>
                <TabsContent value="horarios">
                  <ScheduleFormSection />
                </TabsContent>
                <TabsContent value="detalhes">
                  <DetailsFormSection locations={locations} vehicles={vehicles} users={users} functions={functions} />
                </TabsContent>
              </div>
            </Tabs>

            <DialogFooter className="mt-6">

              <Button type="button" variant="outline" onClick={handleCancel}>

                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading || isSelectDataLoading || (isEditing && !form.formState.isDirty) || !form.formState.isValid}>
                {isLoading || isSelectDataLoading ? "Salvando..." : isEditing ? "Salvar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
