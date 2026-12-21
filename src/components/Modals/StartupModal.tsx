import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectShowStartupDialog,
  setShowStartupDialog,
} from '@/redux/slices/drawerSlice';
import {
  selectSelectedRegion,
  selectSelectedRegionId,
} from '@/redux/slices/statesSlice';
import MapSelectPage from '../Map/MapSelect/MapSelectPage';

export const StartupModal = () => {
  const dispatch = useDispatch();
  const showDialog = useSelector(selectShowStartupDialog);
  const regionSelected = useSelector(selectSelectedRegion);
  const regionSelectedID = useSelector(selectSelectedRegionId);

  return (
    <Dialog
      open={showDialog}
      onOpenChange={(open) => {
        if (!regionSelected || !regionSelectedID) {
          if (!open)
            toast.error('Please select a region before closing the dialog.');
          return;
        }
        dispatch(setShowStartupDialog(open));
      }}
    >
      <DialogContent
        className="max-w-[97vw] p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">Select Region</DialogTitle>
        <DialogDescription className="sr-only">
          Choose a region or state to initialize the geospatial dashboard.
        </DialogDescription>
        <div className="flex w-full h-[85vh] overflow-hidden p-0 rounded-2xl">
          <div className="w-full h-full bg-white">
            <MapSelectPage
              setShowDialog={(val: boolean) =>
                dispatch(setShowStartupDialog(val))
              }
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
