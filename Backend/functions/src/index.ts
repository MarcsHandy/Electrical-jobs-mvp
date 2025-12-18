import {setGlobalOptions} from "firebase-functions";

// Set global options for all functions
setGlobalOptions({maxInstances: 10});
